import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Camera,
  Search,
  ShoppingCart,
  User,
  Package,
  Home,
  LayoutDashboard,
  ChevronDown,
  CreditCard,
  Headphones,
  Heart,
  LogOut,
  Mic,
  MicOff,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  X,
  MapPin,
} from 'lucide-react';
import { productApi } from '../api/client';
import { useApp } from '../context/AppContext';
import { translateCategory } from '../utils/i18n';
import { isVoiceSupported, startVoiceSearch } from '../utils/voiceSearch';
import VisualSearchModal from './VisualSearchModal';

const CATEGORY_THUMBNAILS = {
  '': 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=200&q=80',
  Electronics: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=200&q=80',
  'Mobiles & Laptops': 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=200&q=80',
  Footwear: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=200&q=80',
  Fashion: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=200&q=80',
  'Home & Kitchen': 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=200&q=80',
  'Gifts & Beauty': 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=200&q=80',
  'Grocery & Gourmet': 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=200&q=80',
  'Sports & Fitness': 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=200&q=80',
  'Books & Stationery': 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=200&q=80',
  'Toys & Gaming': 'https://images.unsplash.com/photo-1592840496694-26d035b52b48?w=200&q=80',
};

export default function Navbar() {
  const {
    user,
    cartCount,
    wishlistIds,
    logout,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    showToast,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    theme,
    toggleTheme,
    language,
    t,
    deliveryPincode,
    deliveryCityLabel,
    updateDeliveryPincode,
  } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [categories, setCategories] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [editingPin, setEditingPin] = useState(false);
  const [pinDraft, setPinDraft] = useState(deliveryPincode);
  const [listening, setListening] = useState(false);
  const [lensOpen, setLensOpen] = useState(false);
  const [lensInitial, setLensInitial] = useState(null);
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    const handleOpenLens = (e) => {
      setLensInitial(e?.detail || null);
      setLensOpen(true);
    };
    window.addEventListener('kartify:open-lens', handleOpenLens);
    return () => window.removeEventListener('kartify:open-lens', handleOpenLens);
  }, []);

  useEffect(() => {
    setPinDraft(deliveryPincode);
  }, [deliveryPincode]);

  useEffect(() => {
    productApi
      .categories()
      .then((list) => setCategories(Array.isArray(list) ? list : []))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    const close = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (location.pathname !== '/') {
      navigate('/');
    }
  };

  const handlePincodeSave = (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pinDraft.trim())) {
      showToast('Enter a valid 6-digit pincode', 'error');
      return;
    }
    const clean = pinDraft.trim();
    updateDeliveryPincode(clean);
    setEditingPin(false);
    showToast(`Delivery pincode updated to ${clean}`);
  };

  return (
    <>
      <div className="utility-strip">
        <div className="container utility-inner">
          <span>{t('freeShippingUtility')}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span>{t('trackingUtility')}</span>
            <Link to="/admin/login" style={{ color: '#fbbf24', fontWeight: 700 }}>
              {t('adminSellerPortal')}
            </Link>
          </div>
        </div>
      </div>

      <header className="top-header">
        <div className="container">
          <div className="header-inner">
            <Link
              to="/"
              className="brand-logo"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('');
              }}
            >
              <span className="brand-mark">K</span>
              <span>
                Kartify<span className="brand-sub">Plus</span>
              </span>
            </Link>

            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="pincode-btn"
                onClick={() => {
                  setPinDraft(deliveryPincode);
                  setEditingPin((v) => !v);
                }}
              >
                <MapPin size={16} color="var(--brand)" />
                <div>
                  <span>{t('deliveringTo')}</span>
                  <strong className="tabular">{deliveryCityLabel} {deliveryPincode}</strong>
                </div>
              </button>

              {editingPin && (
                <form
                  onSubmit={handlePincodeSave}
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    left: 0,
                    background: 'var(--surface)',
                    color: 'var(--ink)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: 8,
                    padding: 12,
                    boxShadow: 'var(--shadow-md)',
                    zIndex: 90,
                    width: 240,
                    display: 'grid',
                    gap: 8,
                  }}
                >
                  <div style={{ fontSize: '0.8rem', fontWeight: 700 }}>{t('updatePincode')}</div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      className="text-input"
                      style={{ padding: '6px 10px', fontSize: '0.84rem' }}
                      maxLength={6}
                      value={pinDraft}
                      onChange={(e) => setPinDraft(e.target.value)}
                      placeholder={t('pincodePlaceholder')}
                    />
                    <button type="submit" className="btn btn-primary btn-sm">
                      {t('apply')}
                    </button>
                  </div>
                </form>
              )}
            </div>

            <form className="search-form" onSubmit={handleSearch}>
              <input
                type="text"
                placeholder={t('searchPlaceholder')}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (location.pathname !== '/') navigate('/');
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                >
                  <X size={16} />
                </button>
              )}
              {isVoiceSupported() && (
                <button
                  type="button"
                  aria-label="Voice Search"
                  title={listening ? 'Listening...' : 'Search by Voice'}
                  style={{ color: listening ? '#dc2626' : 'var(--brand)' }}
                  onClick={() => {
                    if (listening) return;
                    setListening(true);
                    startVoiceSearch({
                      langCode: language,
                      onResult: (spoken) => {
                        setSearchQuery(spoken);
                        if (location.pathname !== '/') navigate('/');
                        showToast(`Searching for "${spoken}"`);
                      },
                      onError: (msg) => showToast(msg, 'error'),
                      onEnd: () => setListening(false),
                    });
                  }}
                >
                  {listening ? <MicOff size={17} /> : <Mic size={17} />}
                </button>
              )}
              <button
                type="button"
                aria-label="Visual Search by Photo"
                title={t('kartifyLens')}
                style={{ color: 'var(--cta)' }}
                onClick={() => {
                  setLensInitial(null);
                  setLensOpen(true);
                }}
              >
                <Camera size={17} />
              </button>
              <button type="submit" aria-label="Search">
                <Search size={18} />
              </button>
            </form>

            <div className="header-actions">
              <button
                type="button"
                className="nav-action"
                onClick={toggleTheme}
                aria-label="Toggle dark or light theme"
                title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {theme === 'dark' ? <Sun size={17} color="#fbbf24" /> : <Moon size={17} />}
                <span className="desktop-only">{theme === 'dark' ? t('light') : t('dark')}</span>
              </button>

              {user && (
                <div ref={notifRef} style={{ position: 'relative' }}>
                  <button
                    type="button"
                    className="nav-action"
                    onClick={() => {
                      setNotifOpen((o) => !o);
                      setMenuOpen(false);
                    }}
                    aria-label="Customer Notifications"
                    title="Order Updates & OTP Alerts"
                  >
                    <Bell size={17} />
                    {unreadCount > 0 && <span className="cart-badge tabular">{unreadCount}</span>}
                  </button>

                  {notifOpen && (
                    <div
                      style={{
                        position: 'absolute',
                        right: 0,
                        top: 'calc(100% + 6px)',
                        width: 340,
                        maxWidth: '90vw',
                        background: 'var(--surface)',
                        color: 'var(--ink)',
                        borderRadius: 10,
                        border: '1px solid var(--border-strong)',
                        boxShadow: 'var(--shadow-md)',
                        padding: 10,
                        zIndex: 85,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 8, borderBottom: '1px solid var(--border)' }}>
                        <strong style={{ fontSize: '0.88rem' }}>
                          {t('notifications')} ({unreadCount})
                        </strong>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={markAllNotificationsRead}
                            style={{ border: 'none', background: 'transparent', color: 'var(--brand)', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
                          >
                            {t('markAllRead')}
                          </button>
                        )}
                      </div>

                      <div style={{ maxHeight: 340, overflowY: 'auto', display: 'grid', gap: 6, marginTop: 8 }}>
                        {notifications.length === 0 ? (
                          <div style={{ padding: '16px 8px', textAlign: 'center', fontSize: '0.82rem', color: 'var(--muted)' }}>
                            {t('noAlertsYet')}
                          </div>
                        ) : (
                          notifications.map((n) => (
                            <button
                              type="button"
                              key={n.id}
                              onClick={() => {
                                markNotificationRead(n.id);
                                setNotifOpen(false);
                                if (String(n.referenceId || '').startsWith('ORD')) {
                                  navigate(`/orders/${n.referenceId}`);
                                }
                              }}
                              style={{
                                textAlign: 'left',
                                border: '1px solid var(--border)',
                                borderRadius: 8,
                                padding: '8px 10px',
                                background: n.read ? 'var(--surface)' : 'var(--surface-subtle)',
                                cursor: 'pointer',
                                display: 'grid',
                                gap: 3,
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                                <span style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--ink)' }}>
                                  {n.title}
                                </span>
                                <span style={{ fontSize: '0.7rem', color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                                  {n.createdAt
                                    ? new Date(n.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
                                    : ''}
                                </span>
                              </div>
                              <div style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)', lineHeight: 1.35 }}>
                                {n.message}
                              </div>
                              {n.otpCode && (
                                <div
                                  style={{
                                    marginTop: 4,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    width: 'fit-content',
                                    background: '#fef3c7',
                                    color: '#92400e',
                                    border: '1px solid #fcd34d',
                                    borderRadius: 6,
                                    padding: '2px 8px',
                                    fontSize: '0.78rem',
                                    fontWeight: 800,
                                    letterSpacing: '0.06em',
                                  }}
                                >
                                  OTP: {n.otpCode}
                                </div>
                              )}
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <Link to="/wishlist" className="nav-action desktop-only" title={t('myWishlist')}>
                <Heart size={17} color={wishlistIds?.length > 0 ? '#e11d48' : 'currentColor'} />
                <span>{t('myWishlist')}</span>
                {wishlistIds?.length > 0 && <span className="cart-badge tabular">{wishlistIds.length}</span>}
              </Link>

              <Link to="/orders" className="nav-action desktop-only">
                <Package size={17} />
                <span>{t('orders')}</span>
              </Link>

              <Link to="/cart" className="nav-action desktop-only">
                <ShoppingCart size={17} />
                <span>{t('cart')}</span>
                {cartCount > 0 && <span className="cart-badge tabular">{cartCount}</span>}
              </Link>

              {user ? (
                <div ref={dropdownRef} style={{ position: 'relative' }}>
                  <button
                    type="button"
                    className="nav-action nav-action-bordered"
                    onClick={() => {
                      setMenuOpen((o) => !o);
                      setNotifOpen(false);
                    }}
                  >
                    <span className="user-avatar-sm">
                      {(user.fullName || user.username || 'U')
                        .split(' ')
                        .map((p) => p[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </span>
                    <span>{user.fullName?.split(' ')[0] || user.username}</span>
                    <ChevronDown size={14} />
                  </button>

                  {menuOpen && (
                    <div className="user-menu-dropdown">
                      <div style={{ padding: '10px 10px 10px', borderBottom: '1px solid var(--border)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className="user-avatar-sm" style={{ width: 34, height: 34, fontSize: '0.82rem' }}>
                          {(user.fullName || user.username || 'U')
                            .split(' ')
                            .map((p) => p[0])
                            .join('')
                            .slice(0, 2)
                            .toUpperCase()}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {user.fullName || user.username}
                          </div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {user.email || `@${user.username}`}
                          </div>
                          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#d97706', marginTop: 2 }}>
                            🪙 {Number(user.superCoins || 0)} SuperCoins
                          </div>
                        </div>
                      </div>

                      <Link
                        to="/dashboard?tab=overview"
                        className="user-menu-item"
                        onClick={() => setMenuOpen(false)}
                      >
                        <User size={15} color="var(--brand)" /> {t('myProfile')}
                      </Link>
                      <Link
                        to="/orders"
                        className="user-menu-item"
                        onClick={() => setMenuOpen(false)}
                      >
                        <Package size={15} color="var(--brand)" /> {t('myOrders')}
                      </Link>
                      <Link
                        to="/dashboard?tab=addresses"
                        className="user-menu-item"
                        onClick={() => setMenuOpen(false)}
                      >
                        <MapPin size={15} color="var(--green)" /> {t('savedAddresses')}
                      </Link>
                      <Link
                        to="/dashboard?tab=payments"
                        className="user-menu-item"
                        onClick={() => setMenuOpen(false)}
                      >
                        <CreditCard size={15} color="var(--cta)" /> {t('payments')}
                      </Link>
                      <Link
                        to="/dashboard?tab=settings"
                        className="user-menu-item"
                        onClick={() => setMenuOpen(false)}
                      >
                        <Settings size={15} /> {t('accountSettings')}
                      </Link>
                      <Link
                        to="/help"
                        className="user-menu-item"
                        onClick={() => setMenuOpen(false)}
                      >
                        <Headphones size={15} color="var(--brand)" /> {t('helpCenter')}
                      </Link>

                      {user.role === 'ADMIN' && (
                        <Link
                          to="/admin"
                          className="user-menu-item"
                          onClick={() => setMenuOpen(false)}
                        >
                          <ShieldCheck size={15} color="var(--brand)" /> {t('adminDashboard')}
                        </Link>
                      )}

                      <div style={{ borderTop: '1px solid var(--border)', marginTop: 4, paddingTop: 4 }}>
                        <button
                          type="button"
                          className="user-menu-item"
                          style={{ color: 'var(--danger)' }}
                          onClick={async () => {
                            setMenuOpen(false);
                            await logout();
                            navigate('/');
                          }}
                        >
                          <LogOut size={15} /> {t('signOut')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <Link to="/register" className="nav-action desktop-only">
                    <span>{t('signUp')}</span>
                  </Link>
                  <Link to="/login" className="nav-action nav-action-bordered">
                    <User size={16} />
                    <span>{t('signIn')}</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="category-shelf">
          <div className="container">
            <div className="category-shelf-list">
              {['', ...categories].map((cat) => (
                <button
                  key={cat || 'all'}
                  type="button"
                  className={`cat-visual-btn ${selectedCategory === cat ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedCategory(cat);
                    if (location.pathname !== '/') navigate('/');
                  }}
                >
                  <img
                    src={CATEGORY_THUMBNAILS[cat] || CATEGORY_THUMBNAILS['']}
                    alt={cat || 'All'}
                    onError={(e) => {
                      e.currentTarget.src = CATEGORY_THUMBNAILS[''];
                    }}
                  />
                  <span>{translateCategory(language, cat)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <Link
          to="/"
          className={`mobile-nav-item ${location.pathname === '/' ? 'active' : ''}`}
          onClick={() => setSelectedCategory('')}
        >
          <Home size={19} />
          <span>{t('home')}</span>
        </Link>

        <Link
          to={user ? '/dashboard' : '/login'}
          className={`mobile-nav-item ${location.pathname === '/dashboard' || location.pathname === '/account' ? 'active' : ''}`}
        >
          <LayoutDashboard size={19} />
          <span>{user ? t('dashboard') : t('account')}</span>
        </Link>

        <Link
          to="/orders"
          className={`mobile-nav-item ${location.pathname.startsWith('/orders') ? 'active' : ''}`}
        >
          <Package size={19} />
          <span>{t('orders')}</span>
        </Link>

        <Link
          to="/cart"
          className={`mobile-nav-item ${location.pathname === '/cart' ? 'active' : ''}`}
        >
          <ShoppingCart size={19} />
          {cartCount > 0 && <span className="mobile-cart-dot tabular">{cartCount}</span>}
          <span>{t('cart')}</span>
        </Link>
      </nav>

      <VisualSearchModal
        open={lensOpen}
        initialQuery={lensInitial}
        onClose={() => setLensOpen(false)}
      />
    </>
  );
}
