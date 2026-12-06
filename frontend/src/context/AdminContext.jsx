import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { adminApi } from '../api/client';
import { useApp } from './AppContext';

const AdminContext = createContext(null);

export function AdminProvider({ children }) {
  const {
    user: authUser,
    notifications,
    unreadCount,
    lastRealtimeEventAt,
    markNotificationRead,
    markAllNotificationsRead,
    theme,
    setTheme,
    toggleTheme,
    language,
    setLanguage,
    t,
  } = useApp();

  const darkMode = theme === 'dark';
  const setDarkMode = useCallback(
    (val) => {
      const next = typeof val === 'function' ? val(theme === 'dark') : Boolean(val);
      setTheme(next ? 'dark' : 'light');
    },
    [theme, setTheme]
  );

  const [analytics, setAnalytics] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

  const [globalSearch, setGlobalSearch] = useState('');
  const [compactTables, setCompactTables] = useState(false);
  const [adminToast, setAdminToast] = useState(null);

  const [adminProfile, setAdminProfile] = useState({
    name: authUser?.fullName || 'Kartify Admin',
    email: authUser?.email || 'admin@kartify.in',
    role: authUser?.role || 'ADMIN',
    phone: authUser?.phone || '+91 98111 22233',
  });

  useEffect(() => {
    if (authUser) {
      setAdminProfile({
        name: authUser.fullName || authUser.username || 'Kartify Admin',
        email: authUser.email || 'admin@kartify.in',
        role: authUser.role || 'ADMIN',
        phone: authUser.phone || '+91 98111 22233',
      });
    }
  }, [authUser]);

  const [storeInfo, setStoreInfo] = useState({
    storeName: 'Kartify India',
    supportEmail: 'support@kartify.in',
    currency: 'INR (₹)',
    timezone: 'Asia/Kolkata (IST)',
    lowStockThreshold: 5,
  });

  const notify = useCallback((message, type = 'success') => {
    setAdminToast({ message, type });
    window.clearTimeout(window.__admToastTimer);
    window.__admToastTimer = window.setTimeout(() => setAdminToast(null), 3200);
  }, []);

  const refreshAdminData = useCallback(async (silent = false) => {
    if (!authUser || authUser.role !== 'ADMIN') {
      setLoadingData(false);
      return;
    }
    if (!silent) {
      setLoadingData(true);
    }
    try {
      const [an, prods, cats, ords, usrs, pays] = await Promise.all([
        adminApi.analytics().catch(() => null),
        adminApi.products().catch(() => []),
        adminApi.categories().catch(() => []),
        adminApi.orders().catch(() => []),
        adminApi.users().catch(() => []),
        adminApi.payments().catch(() => []),
      ]);

      if (an) setAnalytics(an);

      const mappedProducts = (Array.isArray(prods) ? prods : []).map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description || '',
        brand: p.brand || 'Kartify',
        category: p.category || '',
        price: Number(p.price || 0),
        mrp: Number(p.mrp || p.price || 0),
        discount:
          p.mrp && Number(p.mrp) > Number(p.price)
            ? Math.round(((Number(p.mrp) - Number(p.price)) / Number(p.mrp)) * 100)
            : 0,
        stock: Number(p.stock || 0),
        reserved: 0,
        threshold: 5,
        rating: Number(p.rating || 4.3),
        status: p.active === false ? 'INACTIVE' : 'ACTIVE',
        image: p.imageUrl || (p.imageUrls && p.imageUrls[0]) || '',
      }));
      setProducts(mappedProducts);

      const catCounts = {};
      mappedProducts.forEach((p) => {
        if (p.category) catCounts[p.category] = (catCounts[p.category] || 0) + 1;
      });
      setCategories(
        (Array.isArray(cats) ? cats : []).map((c) => ({
          id: c.categoryId,
          name: c.categoryName,
          productCount: catCounts[c.categoryName] || 0,
          status: 'ACTIVE',
          description: `${catCounts[c.categoryName] || 0} active catalog product(s)`,
        }))
      );

      setOrders(
        (Array.isArray(ords) ? ords : []).map((o) => ({
          id: o.orderId || o.id,
          orderNumber: o.orderNumber || o.orderId,
          customer: o.deliveryName || o.username || 'Customer',
          customerEmail: o.customerEmail || '',
          product:
            o.items && o.items.length > 0
              ? o.items.length > 1
                ? `${o.items[0].productName} (+${o.items.length - 1})`
                : o.items[0].productName
              : 'Order',
          items: (o.items || []).map((it) => ({
            name: it.productName,
            qty: it.quantity,
            price: Number(it.unitPrice || it.pricePerUnit || 0),
          })),
          amount: Number(o.totalAmount || 0),
          paymentStatus: o.paymentStatus || 'PENDING',
          orderStatus: o.orderStatus || 'ORDER_CONFIRMED',
          txStatus: o.status || 'PENDING',
          date: o.createdAt ? String(o.createdAt).slice(0, 10) : '',
          displayDate: o.createdAt ? new Date(o.createdAt).toLocaleDateString('en-IN') : '',
          shippingAddress: o.deliveryAddressText || '',
        }))
      );

      setUsers(
        (Array.isArray(usrs) ? usrs : []).map((u) => ({
          id: u.userId,
          name: u.fullName || u.username,
          username: u.username,
          email: u.email,
          phone: u.phone || '',
          role: u.role,
          status: 'ACTIVE',
          registeredAt: u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-IN') : '',
          ordersCount: Number(u.orderCount || 0),
          totalSpent: Number(u.totalSpent || 0),
        }))
      );

      setPayments(
        (Array.isArray(pays) ? pays : []).map((p) => ({
          id: p.id,
          transactionId: p.transactionId || p.razorpayOrderId || `PAY-${p.id}`,
          orderId: p.orderNumber || '—',
          customer: p.paymentDetailsMasked || 'Online Checkout',
          amount: Number(p.amount || 0),
          method: (p.paymentMethod || 'RAZORPAY').replaceAll('_', ' '),
          status: p.status || 'PENDING',
          failureReason: p.failureReason || '',
          date: p.createdAt ? String(p.createdAt).slice(0, 10) : '',
          displayDate: p.createdAt ? new Date(p.createdAt).toLocaleString('en-IN') : '',
        }))
      );
    } finally {
      setLoadingData(false);
    }
  }, [authUser]);

  useEffect(() => {
    refreshAdminData();
  }, [refreshAdminData]);

  useEffect(() => {
    if (lastRealtimeEventAt > 0) {
      refreshAdminData(true);
    }
  }, [lastRealtimeEventAt, refreshAdminData]);

  return (
    <AdminContext.Provider
      value={{
        analytics,
        loadingData,
        refreshAdminData,
        products,
        setProducts,
        categories,
        setCategories,
        orders,
        setOrders,
        users,
        setUsers,
        payments,
        setPayments,
        globalSearch,
        setGlobalSearch,
        darkMode,
        setDarkMode,
        toggleTheme,
        language,
        setLanguage,
        t,
        compactTables,
        setCompactTables,
        adminProfile,
        setAdminProfile,
        storeInfo,
        setStoreInfo,
        notifications,
        unreadCount,
        markNotificationRead,
        markAllNotificationsRead,
        adminToast,
        notify,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used inside AdminProvider');
  return ctx;
}
