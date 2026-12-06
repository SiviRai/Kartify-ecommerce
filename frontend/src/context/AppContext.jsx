import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { API_BASE_URL, addressApi, authApi, cartApi, getStoredAuthToken, notificationsApi, userApi, wishlistApi } from '../api/client';
import { getDeliveryPincode, saveDeliveryPincode } from '../utils/cookies';
import { translate } from '../utils/i18n';

const AppContext = createContext(null);

const EMPTY_CART = {
  items: [],
  totalProducts: 0,
  totalQuantity: 0,
  mrpTotal: 0,
  subtotal: 0,
  discountAmount: 0,
  shipping: 0,
  deliveryFee: 0,
  total: 0,
  totalAmount: 0,
};

export function AppProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('kartify_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [cart, setCart] = useState(EMPTY_CART);
  const [cartCount, setCartCount] = useState(0);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [toast, setToast] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [lastRealtimeEventAt, setLastRealtimeEventAt] = useState(0);
  const [defaultAddress, setDefaultAddress] = useState(null);
  const [deliveryPincode, setDeliveryPincode] = useState(() => getDeliveryPincode(null));
  const [deliveryCityLabel, setDeliveryCityLabel] = useState('India');
  const [theme, setTheme] = useState(() => localStorage.getItem('kartify_theme') || 'light');
  const [language, setLanguage] = useState(() => localStorage.getItem('kartify_lang') || 'en');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('kartify_theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = language;
    localStorage.setItem('kartify_lang', language);
  }, [language]);

  const t = useCallback((key) => translate(language, key), [language]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const token = Boolean(user);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 2900 ? null : prev));
    }, 3000);
  }, []);

  const refreshCartCount = useCallback(async () => {
    try {
      const res = await cartApi.count();
      setCartCount(res?.count ?? 0);
    } catch {
      setCartCount(0);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const data = await cartApi.get();
      setCart(data);
      setCartCount(data?.totalQuantity ?? 0);
      return data;
    } catch {
      setCart(EMPTY_CART);
      setCartCount(0);
      return EMPTY_CART;
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await notificationsApi.list();
      setNotifications(Array.isArray(res?.notifications) ? res.notifications : []);
      setUnreadCount(Number(res?.unreadCount || 0));
    } catch {
      setNotifications([]);
      setUnreadCount(0);
    }
  }, []);

  const markNotificationRead = useCallback(async (id) => {
    try {
      const res = await notificationsApi.markRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      setUnreadCount(Number(res?.unreadCount ?? 0));
    } catch {
      // ignore
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    try {
      await notificationsApi.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  }, []);

  const refreshDefaultAddress = useCallback(async (activeUser = user) => {
    if (!activeUser?.userId) {
      setDefaultAddress(null);
      setDeliveryPincode(getDeliveryPincode(null));
      setDeliveryCityLabel('India');
      return null;
    }
    try {
      const list = await addressApi.list();
      const arr = Array.isArray(list) ? list : [];
      const primary = arr.find((a) => a.default) || arr[0] || null;
      if (primary) {
        setDefaultAddress(primary);
        setDeliveryPincode(primary.pincode || getDeliveryPincode(activeUser.userId));
        setDeliveryCityLabel(primary.city || 'India');
        if (primary.pincode) {
          saveDeliveryPincode(primary.pincode, activeUser.userId);
        }
        return primary;
      }
      setDefaultAddress(null);
      setDeliveryPincode(getDeliveryPincode(activeUser.userId));
      setDeliveryCityLabel('India');
      return null;
    } catch {
      setDefaultAddress(null);
      setDeliveryPincode(getDeliveryPincode(activeUser.userId));
      setDeliveryCityLabel('India');
      return null;
    }
  }, [user]);

  const updateDeliveryPincode = useCallback((pin) => {
    const clean = String(pin || '').trim();
    setDeliveryPincode(clean);
    saveDeliveryPincode(clean, user?.userId || null);
    if (!defaultAddress || defaultAddress.pincode !== clean) {
      setDeliveryCityLabel('India');
    } else {
      setDeliveryCityLabel(defaultAddress.city || 'India');
    }
  }, [user?.userId, defaultAddress]);

  const refreshWishlistIds = useCallback(async () => {
    try {
      const ids = await wishlistApi.ids();
      setWishlistIds(Array.isArray(ids) ? ids : []);
    } catch {
      setWishlistIds([]);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      const profile = await userApi.getProfile();
      setUser(profile);
      localStorage.setItem('kartify_user', JSON.stringify(profile));
      await Promise.all([
        refreshCartCount(),
        refreshNotifications(),
        refreshDefaultAddress(profile),
        refreshWishlistIds(),
      ]);
    } catch {
      localStorage.removeItem('kartify_user');
      setUser(null);
      setCart(EMPTY_CART);
      setCartCount(0);
      setWishlistIds([]);
      setNotifications([]);
      setUnreadCount(0);
      setDefaultAddress(null);
      setDeliveryPincode(getDeliveryPincode(null));
      setDeliveryCityLabel('India');
    }
  }, [refreshCartCount, refreshNotifications, refreshDefaultAddress, refreshWishlistIds]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    if (!user?.userId) return undefined;
    refreshNotifications();

    const streamToken = getStoredAuthToken();
    const streamUrl = `${API_BASE_URL}/api/notifications/stream${streamToken ? `?token=${encodeURIComponent(streamToken)}` : ''}`;
    const stream = new EventSource(streamUrl, { withCredentials: true });
    const handleNotif = (event) => {
      try {
        const incoming = JSON.parse(event.data);
        setNotifications((prev) => [incoming, ...prev.filter((n) => n.id !== incoming.id)].slice(0, 50));
        setUnreadCount((c) => c + 1);
        setLastRealtimeEventAt(Date.now());
        if (incoming.title) {
          const text = incoming.otpCode
            ? `${incoming.title}: OTP ${incoming.otpCode}`
            : incoming.title;
          showToast(text, incoming.type === 'ORDER_CANCELLED' ? 'info' : 'success');
        }
      } catch {
        // ignore malformed event
      }
    };
    const handleRefresh = () => {
      setLastRealtimeEventAt(Date.now());
    };

    stream.addEventListener('notification', handleNotif);
    stream.addEventListener('admin-refresh', handleRefresh);

    return () => {
      stream.removeEventListener('notification', handleNotif);
      stream.removeEventListener('admin-refresh', handleRefresh);
      stream.close();
    };
  }, [user?.userId, refreshNotifications, showToast]);

  const login = async (username, password, options = {}) => {
    const data = await authApi.login({ username, password });
    const loggedInUser = data.user || { username: data.username, role: data.role, fullName: data.username };
    if (options.requireAdmin && loggedInUser.role !== 'ADMIN') {
      try {
        await authApi.logout();
      } catch {
        // ignore logout failure on rejected admin login
      }
      throw new Error('Access denied');
    }
    localStorage.setItem('kartify_user', JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    await Promise.all([
      refreshCartCount(),
      refreshNotifications(),
      refreshDefaultAddress(loggedInUser),
      refreshWishlistIds(),
    ]);
    showToast(`Welcome back, ${loggedInUser.fullName || loggedInUser.username}!`);
    return loggedInUser;
  };

  const register = async (payload) => {
    const createdUser = await authApi.register(payload);
    showToast('Account created! Please sign in.');
    return createdUser;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore if session already expired
    }
    localStorage.removeItem('kartify_user');
    setUser(null);
    setCart(EMPTY_CART);
    setCartCount(0);
    setWishlistIds([]);
    setNotifications([]);
    setUnreadCount(0);
    setDefaultAddress(null);
    setDeliveryPincode(getDeliveryPincode(null));
    setDeliveryCityLabel('India');
    showToast('Logged out successfully', 'info');
  };

  const addToCart = async (productId, quantity = 1) => {
    if (!user) {
      showToast('Please log in to add items to your cart', 'error');
      return false;
    }
    try {
      const updated = await cartApi.add(productId, quantity);
      setCart(updated);
      await refreshCartCount();
      showToast('Added to cart');
      return true;
    } catch (err) {
      showToast(err.message, 'error');
      return false;
    }
  };

  const updateCartItem = async (productId, quantity) => {
    try {
      const updated = await cartApi.update(productId, quantity);
      setCart(updated);
      await refreshCartCount();
      return updated;
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    }
  };

  const removeCartItem = async (productId) => {
    try {
      const updated = await cartApi.remove(productId);
      setCart(updated);
      await refreshCartCount();
      showToast('Removed from cart', 'info');
      return updated;
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    }
  };

  const isWishlisted = useCallback(
    (productId) => wishlistIds.some((wid) => Number(wid) === Number(productId)),
    [wishlistIds]
  );

  const toggleWishlist = useCallback(
    async (productId) => {
      if (!user) {
        showToast('Please sign in to save items to your wishlist', 'info');
        return false;
      }
      try {
        const res = await wishlistApi.toggle(productId);
        if (Array.isArray(res?.productIds)) {
          setWishlistIds(res.productIds);
        }
        showToast(res?.wishlisted ? 'Saved to wishlist' : 'Removed from wishlist', 'info');
        return Boolean(res?.wishlisted);
      } catch (err) {
        showToast(err.message, 'error');
        return false;
      }
    },
    [user, showToast]
  );

  return (
    <AppContext.Provider
      value={{
        token,
        user,
        setUser,
        cart,
        cartCount,
        wishlistIds,
        isWishlisted,
        toggleWishlist,
        refreshWishlistIds,
        refreshCart,
        refreshCartCount,
        refreshProfile,
        login,
        register,
        logout,
        addToCart,
        updateCartItem,
        removeCartItem,
        searchQuery,
        setSearchQuery,
        selectedCategory,
        setSelectedCategory,
        toast,
        showToast,
        notifications,
        unreadCount,
        lastRealtimeEventAt,
        refreshNotifications,
        markNotificationRead,
        markAllNotificationsRead,
        defaultAddress,
        deliveryPincode,
        deliveryCityLabel,
        refreshDefaultAddress,
        updateDeliveryPincode,
        theme,
        setTheme,
        toggleTheme,
        language,
        setLanguage,
        t,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
