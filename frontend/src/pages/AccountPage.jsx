import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bell,
  Coins,
  CreditCard,
  Globe,
  Headphones,
  KeyRound,
  LogOut,
  MapPin,
  Moon,
  Package,
  Plus,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Trash2,
  Truck,
  User,
} from 'lucide-react';
import { addressApi, orderApi, userApi, walletApi } from '../api/client';
import { useApp } from '../context/AppContext';
import { SUPPORTED_LANGUAGES } from '../utils/i18n';

export default function AccountPage() {
  const {
    user,
    setUser,
    token,
    cartCount,
    logout,
    showToast,
    theme,
    setTheme,
    language,
    setLanguage,
    t,
    refreshDefaultAddress,
  } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get('tab') || 'overview';
  const [tab, setTabState] = useState(initialTab);
  const [notifPrefs, setNotifPrefs] = useState(() => {
    try {
      const saved = localStorage.getItem('kartify_user_prefs');
      return saved
        ? JSON.parse(saved)
        : { orderAlerts: true, otpAlerts: true, loginAlerts: true };
    } catch {
      return { orderAlerts: true, otpAlerts: true, loginAlerts: true };
    }
  });

  useEffect(() => {
    const qTab = searchParams.get('tab');
    if (qTab && ['overview', 'addresses', 'payments', 'wallet', 'settings'].includes(qTab)) {
      setTabState(qTab);
    }
  }, [searchParams]);

  const setTab = (next) => {
    setTabState(next);
    setSearchParams({ tab: next });
  };
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [addresses, setAddresses] = useState([]);
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [wallet, setWallet] = useState({ balance: Number(user?.superCoins || 0), transactions: [] });
  const [showAdd, setShowAdd] = useState(false);
  const [newAddr, setNewAddr] = useState({
    recipientName: user?.fullName || '',
    phone: user?.phone || '',
    addressLine: '',
    landmark: '',
    city: '',
    state: '',
    pincode: '',
    addressType: 'Home',
  });

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    setFullName(user?.fullName || '');
    setPhone(user?.phone || '');
    addressApi.list().then(setAddresses).catch(() => {});
    orderApi.list().then(setOrders).catch(() => {});
    orderApi.paymentHistory().then(setPayments).catch(() => {});
    walletApi.get().then((w) => w && setWallet(w)).catch(() => {});
  }, [token, user, navigate]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    try {
      const updated = await userApi.updateProfile({ fullName, phone });
      setUser(updated);
      localStorage.setItem('kartify_user', JSON.stringify(updated));
      showToast('Profile details updated');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      const saved = await addressApi.add({ ...newAddr, isDefault: true });
      setAddresses((prev) => [saved, ...prev.map((a) => ({ ...a, default: false }))]);
      setShowAdd(false);
      setNewAddr({
        recipientName: user?.fullName || '',
        phone: user?.phone || '',
        addressLine: '',
        landmark: '',
        city: '',
        state: '',
        pincode: '',
        addressType: 'Home',
      });
      showToast('Delivery address saved');
      await refreshDefaultAddress();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSetDefaultAddress = async (id) => {
    try {
      await addressApi.setDefault(id);
      setAddresses((prev) => prev.map((a) => ({ ...a, default: a.id === id })));
      await refreshDefaultAddress();
      showToast('Default delivery address updated');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteAddress = async (id) => {
    await addressApi.remove(id);
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    await refreshDefaultAddress();
    showToast('Address removed', 'info');
  };

  if (!user) return null;

  const activeDeliveries = orders.filter(
    (o) =>
      o.orderStatus !== 'DELIVERED' &&
      o.orderStatus !== 'CANCELLED' &&
      o.orderStatus !== 'RETURNED' &&
      o.status !== 'FAILED'
  ).length;

  return (
    <div className="container page-section">
      {/* Customer Dashboard Header */}
      <div
        className="card"
        style={{
          marginBottom: 16,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div>
          <div style={{ fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--brand)', letterSpacing: '0.06em' }}>
            {t('customerDashboard')}
          </div>
          <h1 style={{ fontSize: '1.4rem', fontWeight: 800, marginTop: 2 }}>
            {t('helloPrefix')} {user.fullName || user.username}
          </h1>
          <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
            @{user.username} • {user.email}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link to="/" className="btn btn-outline btn-sm">
            {t('continueShopping')}
          </Link>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={async () => {
              await logout();
              navigate('/login');
            }}
          >
            <LogOut size={15} /> {t('signOut')}
          </button>
        </div>
      </div>

      {/* Summary Metric Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div className="card" style={{ cursor: 'pointer' }} onClick={() => navigate('/orders')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--muted)', fontWeight: 600 }}>{t('totalOrders')}</span>
            <Package size={18} color="var(--brand)" />
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: 6 }} className="tabular">
            {orders.length}
          </div>
        </div>

        <div className="card" style={{ cursor: 'pointer' }} onClick={() => navigate('/orders')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--muted)', fontWeight: 600 }}>{t('activeShipments')}</span>
            <Truck size={18} color="var(--cta)" />
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: 6 }} className="tabular">
            {activeDeliveries}
          </div>
        </div>

        <div className="card" style={{ cursor: 'pointer' }} onClick={() => setTab('addresses')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--muted)', fontWeight: 600 }}>{t('savedAddresses')}</span>
            <MapPin size={18} color="var(--green)" />
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: 6 }} className="tabular">
            {addresses.length}
          </div>
        </div>

        <div className="card" style={{ cursor: 'pointer' }} onClick={() => navigate('/cart')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--muted)', fontWeight: 600 }}>{t('itemsInCart')}</span>
            <ShoppingBag size={18} color="var(--brand)" />
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: 6 }} className="tabular">
            {cartCount}
          </div>
        </div>

        <div className="card" style={{ cursor: 'pointer' }} onClick={() => setTab('wallet')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--muted)', fontWeight: 600 }}>{t('superCoinsWallet')}</span>
            <Coins size={18} color="#f59e0b" />
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: 6, color: '#d97706' }} className="tabular">
            {Number(wallet?.balance ?? user?.superCoins ?? 0)} Coins
          </div>
        </div>
      </div>

      {/* Dashboard Navigation Tabs */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        {[
          { id: 'overview', label: t('tabOverview') },
          { id: 'addresses', label: `${t('tabAddresses')} (${addresses.length})` },
          { id: 'payments', label: `${t('tabPayments')} (${payments.length})` },
          { id: 'wallet', label: `🪙 ${t('superCoinsWallet')} (${Number(wallet?.balance ?? 0)})` },
          { id: 'settings', label: t('settingsAndSecurity') },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            className={`btn btn-sm ${tab === item.id ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="two-col-layout">
          {/* Recent Orders */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ fontSize: '1.02rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Package size={17} color="var(--brand)" /> {t('recentOrders')}
              </h2>
              <Link to="/orders" style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--brand)' }}>
                {t('viewAllOrders')}
              </Link>
            </div>

            {orders.length === 0 ? (
              <div style={{ padding: '20px 0', color: 'var(--muted)', fontSize: '0.9rem' }}>
                {t('noOrdersPlaced')}{' '}
                <Link to="/" style={{ color: 'var(--brand)', fontWeight: 600 }}>
                  {t('continueShopping')}
                </Link>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                {orders.slice(0, 4).map((order) => (
                  <Link
                    key={order.id}
                    to={`/orders/${order.id}`}
                    style={{
                      padding: 12,
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '0.9rem' }}>#{order.orderNumber}</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                        {order.items?.length} item(s) • {new Date(order.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 700 }} className="tabular">
                        ₹{Number(order.totalAmount).toLocaleString('en-IN')}
                      </div>
                      <span
                        className={`badge ${
                          order.orderStatus === 'DELIVERED'
                            ? 'badge-green'
                            : order.orderStatus === 'CANCELLED' || order.status === 'FAILED'
                            ? 'badge-red'
                            : order.orderStatus === 'RETURNED'
                            ? 'badge-orange'
                            : 'badge-blue'
                        }`}
                      >
                        {order.orderStatus.replaceAll('_', ' ')}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Profile Settings */}
          <div className="card">
            <h2 style={{ fontSize: '1.02rem', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <User size={17} color="var(--brand)" /> {t('personalDetails')}
            </h2>
            <form onSubmit={handleProfileSave} style={{ display: 'grid', gap: 10 }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>{t('fullNameLabel')}</label>
                <input
                  className="text-input"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>{t('usernameLabel')}</label>
                <input className="text-input" value={user.username} disabled />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>{t('emailLabel')}</label>
                <input className="text-input" value={user.email} disabled />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Mobile Number</label>
                <input
                  className="text-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary btn-sm" style={{ width: 'fit-content', marginTop: 4 }}>
                Save Changes
              </button>
            </form>
          </div>
        </div>
      )}

      {tab === 'addresses' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <MapPin size={18} color="var(--brand)" /> Saved Delivery Addresses
            </h2>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowAdd((v) => !v)}>
              <Plus size={14} /> {showAdd ? 'Cancel' : 'Add New Address'}
            </button>
          </div>

          {showAdd && (
            <form onSubmit={handleAddAddress} style={{ display: 'grid', gap: 10, marginBottom: 16, padding: 14, background: 'var(--surface-subtle)', borderRadius: 8, border: '1px solid var(--border)' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
                <input
                  className="text-input"
                  placeholder="Recipient Name"
                  value={newAddr.recipientName}
                  onChange={(e) => setNewAddr({ ...newAddr, recipientName: e.target.value })}
                  required
                />
                <input
                  className="text-input"
                  placeholder="Phone Number"
                  value={newAddr.phone}
                  onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
                  required
                />
              </div>
              <input
                className="text-input"
                placeholder="House No., Street, Locality"
                value={newAddr.addressLine}
                onChange={(e) => setNewAddr({ ...newAddr, addressLine: e.target.value })}
                required
              />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8 }}>
                <input
                  className="text-input"
                  placeholder="City"
                  value={newAddr.city}
                  onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                  required
                />
                <input
                  className="text-input"
                  placeholder="State"
                  value={newAddr.state}
                  onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
                  required
                />
                <input
                  className="text-input"
                  placeholder="Pincode"
                  value={newAddr.pincode}
                  onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary btn-sm" style={{ width: 'fit-content' }}>
                Save Address
              </button>
            </form>
          )}

          {addresses.length === 0 ? (
            <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>No delivery addresses saved yet.</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  style={{ padding: 14, borderRadius: 8, border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', gap: 10 }}
                >
                  <div>
                    <strong>{addr.recipientName}</strong>{' '}
                    <span className="badge badge-blue">{addr.addressType}</span>{' '}
                    {addr.default && <span className="badge badge-green">Default</span>}
                    <div style={{ fontSize: '0.85rem', color: 'var(--ink-secondary)', marginTop: 6 }}>
                      {addr.addressLine}, {addr.city}, {addr.state} - {addr.pincode}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: 3 }}>
                      Mobile: {addr.phone}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
                    {!addr.default && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleSetDefaultAddress(addr.id)}
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      style={{ height: 'fit-content' }}
                      onClick={() => handleDeleteAddress(addr.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'payments' && (
        <div className="card">
          <h2 style={{ fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <CreditCard size={18} color="var(--green)" /> Payment History
          </h2>
          {payments.length === 0 ? (
            <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>No payment transactions yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {payments.map((p) => (
                <div key={p.id} style={{ padding: 12, borderRadius: 8, background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                    <span>Order #{p.orderNumber}</span>
                    <span className="tabular">₹{Number(p.amount).toLocaleString('en-IN')}</span>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--muted)', marginTop: 4 }}>
                    {p.paymentMethod.replaceAll('_', ' ')} • {p.paymentDetailsMasked}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: '0.78rem' }}>
                    <span>TXN: {p.transactionId}</span>
                    <span
                      className={`badge ${
                        p.status === 'SUCCESS' || p.status === 'PAID'
                          ? 'badge-green'
                          : p.status === 'FAILED'
                          ? 'badge-red'
                          : 'badge-orange'
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'wallet' && (
        <div className="card" style={{ display: 'grid', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h2 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Coins size={20} color="#f59e0b" /> {t('superCoinsWallet')}
              </h2>
              <p style={{ fontSize: '0.84rem', color: 'var(--muted)', marginTop: 4 }}>
                Earn 4% SuperCoins on every delivered order (1 SuperCoin = ₹1). Redeem up to 20% at checkout!
              </p>
            </div>
            <div
              style={{
                background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.16), rgba(217, 119, 6, 0.08))',
                border: '1px solid rgba(245, 158, 11, 0.4)',
                borderRadius: 10,
                padding: '10px 18px',
                textAlign: 'right',
              }}
            >
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#b45309', textTransform: 'uppercase' }}>
                Available Balance
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#d97706' }} className="tabular">
                {Number(wallet?.balance ?? 0)} Coins (₹{Number(wallet?.balance ?? 0)})
              </div>
            </div>
          </div>

          {!wallet?.transactions || wallet.transactions.length === 0 ? (
            <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>No SuperCoins activity yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {wallet.transactions.map((tx) => (
                <div
                  key={tx.id}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'var(--surface-subtle)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{tx.description}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--muted)', marginTop: 2 }}>
                      {tx.type} {tx.orderId ? `• #${tx.orderId}` : ''} •{' '}
                      {tx.createdAt ? new Date(tx.createdAt).toLocaleString('en-IN') : ''}
                    </div>
                  </div>
                  <strong
                    className="tabular"
                    style={{
                      color: tx.coins >= 0 ? 'var(--green)' : '#dc2626',
                      fontSize: '0.96rem',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {tx.coins >= 0 ? `+${tx.coins}` : tx.coins} Coins
                  </strong>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'settings' && (
        <div className="two-col-layout">
          <div className="card" style={{ display: 'grid', gap: 14 }}>
            <h2 style={{ fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Settings size={18} color="var(--brand)" /> {t('appearanceTheme')}
            </h2>

            <div style={{ padding: 12, borderRadius: 8, background: 'var(--surface-subtle)', border: '1px solid var(--border)', display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Globe size={16} color="var(--brand)" />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{t('languageTitle')}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                    {t('languageDesc')}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    className={`btn btn-sm ${language === lang.code ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => {
                      setLanguage(lang.code);
                      showToast(`Language switched to ${lang.nativeLabel}`);
                    }}
                  >
                    {lang.nativeLabel}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderRadius: 8, background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{t('displayTheme')}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                  Switch comfortably between Light and Dark mode
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${theme === 'light' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setTheme('light')}
                >
                  <Sun size={14} /> {t('light')}
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${theme === 'dark' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setTheme('dark')}
                >
                  <Moon size={14} /> {t('dark')}
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gap: 8 }}>
              <div style={{ fontWeight: 700, fontSize: '0.86rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Bell size={15} color="var(--brand)" /> Real-Time Alert Preferences
              </div>
              {[
                { key: 'orderAlerts', label: 'Order confirmation & shipping updates' },
                { key: 'otpAlerts', label: '6-digit Delivery & Cancel OTP alerts' },
                { key: 'loginAlerts', label: 'Account sign-in & security alerts' },
              ].map((pref) => (
                <label
                  key={pref.key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '9px 12px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <span>{pref.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(notifPrefs[pref.key])}
                    onChange={(e) => {
                      const updated = { ...notifPrefs, [pref.key]: e.target.checked };
                      setNotifPrefs(updated);
                      localStorage.setItem('kartify_user_prefs', JSON.stringify(updated));
                      showToast('Notification preference updated');
                    }}
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="card" style={{ display: 'grid', gap: 14, height: 'fit-content' }}>
            <h2 style={{ fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldCheck size={18} color="var(--green)" /> Account Security &amp; Support
            </h2>

            <div style={{ padding: 12, borderRadius: 8, background: 'var(--surface-subtle)', border: '1px solid var(--border)', fontSize: '0.84rem', display: 'grid', gap: 6 }}>
              <div style={{ fontWeight: 700 }}>Password &amp; Recovery</div>
              <div style={{ color: 'var(--muted)' }}>
                Need to update your password? Sign out and use OTP-verified Password Reset anytime.
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ width: 'fit-content', marginTop: 4 }}
                onClick={async () => {
                  await logout();
                  navigate('/login');
                }}
              >
                <KeyRound size={14} /> Reset Password via OTP
              </button>
            </div>

            <div style={{ padding: 12, borderRadius: 8, background: 'var(--surface-subtle)', border: '1px solid var(--border)', fontSize: '0.84rem', display: 'grid', gap: 6 }}>
              <div style={{ fontWeight: 700 }}>24x7 Customer Help Center</div>
              <div style={{ color: 'var(--muted)' }}>
                Check FAQs on Delivery/Cancel OTPs, refunds, or raise a support ticket.
              </div>
              <Link to="/help" className="btn btn-primary btn-sm" style={{ width: 'fit-content', marginTop: 4 }}>
                <Headphones size={14} /> Open Help Center
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
