import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  Clock,
  Globe,
  PackagePlus,
  RefreshCw,
  Trash2,
  UserCog,
  UserSearch,
  XCircle,
} from 'lucide-react';
import { adminApi } from '../../api/client';
import { useAdmin } from '../../context/AdminContext';
import { formatINR } from '../../data/mockData';
import StatCard from '../../components/admin/StatCard';
import RevenueChart from '../../components/admin/RevenueChart';
import SalesChart from '../../components/admin/SalesChart';
import OrderStatusChart from '../../components/admin/OrderStatusChart';
import CategoryChart from '../../components/admin/CategoryChart';
import TopProducts from '../../components/admin/TopProducts';
import LowStockAlert from '../../components/admin/LowStockAlert';
import RecentOrders from '../../components/admin/RecentOrders';
import UserGrowthChart from '../../components/admin/UserGrowthChart';
import PaymentStatusChart from '../../components/admin/PaymentStatusChart';
import StatusBadge from '../../components/admin/StatusBadge';
import Modal from '../../components/admin/Modal';

const ACTION_CARDS = [
  { key: 'ADD_PRODUCT', title: 'Add Product', desc: 'Add a new item to catalog', icon: PackagePlus, tone: '#2563eb' },
  { key: 'DELETE_PRODUCT', title: 'Delete Product', desc: 'Remove SKU & clear carts', icon: Trash2, tone: '#dc2626' },
  { key: 'VIEW_USER', title: 'View User Details', desc: 'Inspect account by User ID', icon: UserSearch, tone: '#059669' },
  { key: 'MODIFY_USER', title: 'Modify User', desc: 'Update username, email or role', icon: UserCog, tone: '#7c3aed' },
  { key: 'DAILY_REPORT', title: 'Daily Business', desc: 'Sales report for a specific date', icon: Calendar, tone: '#0284c7' },
  { key: 'MONTHLY_REPORT', title: 'Monthly Business', desc: 'Revenue & categories by month', icon: CalendarDays, tone: '#d97706' },
  { key: 'YEARLY_REPORT', title: 'Yearly Business', desc: 'Annual SUCCESS sales summary', icon: CalendarRange, tone: '#4f46e5' },
  { key: 'OVERALL_REPORT', title: 'Overall Business', desc: 'All-time store performance', icon: Globe, tone: '#0f766e' },
];

export default function Dashboard() {
  const { analytics, products, categories, orders, users, payments, refreshAdminData, t } = useAdmin();
  const [selectedOrder, setSelectedOrder] = useState(null);

  // Reusable modal state for all 8 Admin Operations cards
  const [activeAction, setActiveAction] = useState(null);
  const [modalBusy, setModalBusy] = useState(false);
  const [modalFeedback, setModalFeedback] = useState(null); // { type: 'success' | 'error', text }

  // Add Product state
  const [prodForm, setProdForm] = useState({
    name: '',
    description: '',
    price: '',
    stock: '20',
    category: 'Electronics',
    imageUrl: '',
    brand: 'Kartify',
  });

  // Delete Product state
  const [deleteProductId, setDeleteProductId] = useState('');
  const [confirmDeleteStep, setConfirmDeleteStep] = useState(false);

  // View / Modify User state
  const [lookupUserId, setLookupUserId] = useState('');
  const [foundUser, setFoundUser] = useState(null);
  const [modifyForm, setModifyForm] = useState({
    userId: '',
    username: '',
    email: '',
    role: 'CUSTOMER',
    fullName: '',
  });

  // Business Reports state
  const todayStr = new Date().toISOString().slice(0, 10);
  const nowObj = new Date();
  const [reportDate, setReportDate] = useState(todayStr);
  const [reportMonth, setReportMonth] = useState(String(nowObj.getMonth() + 1));
  const [reportYear, setReportYear] = useState(String(nowObj.getFullYear()));
  const [reportResult, setReportResult] = useState(null);

  const openActionModal = async (key) => {
    setActiveAction(key);
    setModalFeedback(null);
    setModalBusy(false);

    if (key === 'ADD_PRODUCT') {
      setProdForm({
        name: '',
        description: '',
        price: '',
        stock: '20',
        category: categories[0]?.name || 'Electronics',
        imageUrl: '',
        brand: 'Kartify',
      });
    } else if (key === 'DELETE_PRODUCT') {
      setDeleteProductId('');
      setConfirmDeleteStep(false);
    } else if (key === 'VIEW_USER') {
      setLookupUserId('');
      setFoundUser(null);
    } else if (key === 'MODIFY_USER') {
      setModifyForm({ userId: '', username: '', email: '', role: 'CUSTOMER', fullName: '' });
    } else if (key === 'DAILY_REPORT') {
      setReportResult(null);
      await fetchBusinessReport(() => adminApi.dailyReport(reportDate));
    } else if (key === 'MONTHLY_REPORT') {
      setReportResult(null);
      await fetchBusinessReport(() => adminApi.monthlyReport(reportMonth, reportYear));
    } else if (key === 'YEARLY_REPORT') {
      setReportResult(null);
      await fetchBusinessReport(() => adminApi.yearlyReport(reportYear));
    } else if (key === 'OVERALL_REPORT') {
      setReportResult(null);
      await fetchBusinessReport(() => adminApi.overallReport());
    }
  };

  const fetchBusinessReport = async (fetcher) => {
    setModalBusy(true);
    setModalFeedback(null);
    try {
      const res = await fetcher();
      setReportResult(res);
    } catch (err) {
      setModalFeedback({ type: 'error', text: err.message });
    } finally {
      setModalBusy(false);
    }
  };

  const handleAddProductSubmit = async (e) => {
    e.preventDefault();
    setModalBusy(true);
    setModalFeedback(null);
    try {
      const created = await adminApi.addProduct({
        ...prodForm,
        price: prodForm.price,
        stock: prodForm.stock,
      });
      setModalFeedback({
        type: 'success',
        text: `Product "${created.name}" added successfully (ID: ${created.id}).`,
      });
      await refreshAdminData();
    } catch (err) {
      setModalFeedback({ type: 'error', text: err.message });
    } finally {
      setModalBusy(false);
    }
  };

  const handleDeleteProductSubmit = async (e) => {
    e.preventDefault();
    if (!deleteProductId.trim()) {
      setModalFeedback({ type: 'error', text: 'Please enter or select a Product ID.' });
      return;
    }
    if (!confirmDeleteStep) {
      setConfirmDeleteStep(true);
      setModalFeedback(null);
      return;
    }
    setModalBusy(true);
    setModalFeedback(null);
    try {
      const res = await adminApi.deleteProduct(deleteProductId.trim());
      setModalFeedback({ type: 'success', text: res.message || 'Product deleted.' });
      setConfirmDeleteStep(false);
      setDeleteProductId('');
      await refreshAdminData();
    } catch (err) {
      setModalFeedback({ type: 'error', text: err.message });
      setConfirmDeleteStep(false);
    } finally {
      setModalBusy(false);
    }
  };

  const handleViewUserSubmit = async (e) => {
    e.preventDefault();
    if (!lookupUserId.trim()) {
      setModalFeedback({ type: 'error', text: 'Please enter a User ID.' });
      return;
    }
    setModalBusy(true);
    setModalFeedback(null);
    setFoundUser(null);
    try {
      const u = await adminApi.getUserById(lookupUserId.trim());
      setFoundUser(u);
    } catch (err) {
      setModalFeedback({ type: 'error', text: err.message });
    } finally {
      setModalBusy(false);
    }
  };

  const handleLoadModifyUser = async () => {
    if (!modifyForm.userId.trim()) {
      setModalFeedback({ type: 'error', text: 'Enter a User ID first.' });
      return;
    }
    setModalBusy(true);
    setModalFeedback(null);
    try {
      const u = await adminApi.getUserById(modifyForm.userId.trim());
      setModifyForm({
        userId: String(u.userId),
        username: u.username || '',
        email: u.email || '',
        role: u.role || 'CUSTOMER',
        fullName: u.fullName || '',
      });
    } catch (err) {
      setModalFeedback({ type: 'error', text: err.message });
    } finally {
      setModalBusy(false);
    }
  };

  const handleModifyUserSubmit = async (e) => {
    e.preventDefault();
    setModalBusy(true);
    setModalFeedback(null);
    try {
      const updated = await adminApi.modifyUser(modifyForm);
      setModalFeedback({
        type: 'success',
        text: `User #${updated.userId} (${updated.username}) updated successfully.`,
      });
      await refreshAdminData();
    } catch (err) {
      setModalFeedback({ type: 'error', text: err.message });
    } finally {
      setModalBusy(false);
    }
  };

  // Compute live KPI cards from MySQL analytics
  const liveKpis = useMemo(() => {
    const rev = Number(analytics?.totalRevenue ?? orders.filter((o) => o.txStatus === 'SUCCESS').reduce((s, o) => s + o.amount, 0));
    const totalOrds = Number(analytics?.totalOrders ?? orders.length);
    const activeOrds = Number(analytics?.activeOrders ?? orders.filter((o) => o.orderStatus !== 'DELIVERED' && o.orderStatus !== 'CANCELLED' && o.orderStatus !== 'RETURNED').length);
    const totalUsers = users.length;
    const totalProds = Number(analytics?.totalProducts ?? products.length);
    const lowStock = Number(analytics?.lowStockCount ?? products.filter((p) => p.stock <= 15).length);

    return [
      { id: 'revenue', label: 'Total Revenue', value: formatINR(rev), change: 'Live DB', positive: true, subtext: 'confirmed orders', icon: 'IndianRupee', tone: 'indigo' },
      { id: 'orders', label: 'Total Orders', value: totalOrds.toLocaleString('en-IN'), change: `${analytics?.deliveredOrders ?? 0} delivered`, positive: true, subtext: 'all orders', icon: 'ShoppingBag', tone: 'blue' },
      { id: 'users', label: 'Total Users', value: totalUsers.toLocaleString('en-IN'), change: `${analytics?.totalCustomers ?? 0} customers`, positive: true, subtext: 'registered', icon: 'Users', tone: 'emerald' },
      { id: 'products', label: 'Active Products', value: totalProds.toLocaleString('en-IN'), change: 'Catalog', positive: true, subtext: 'active SKUs', icon: 'Package', tone: 'violet' },
      { id: 'pending', label: 'Active Shipments', value: activeOrds.toLocaleString('en-IN'), change: 'In Progress', positive: true, subtext: 'awaiting delivery', icon: 'TrendingUp', tone: 'amber' },
      { id: 'lowstock', label: 'Low Stock SKUs', value: lowStock.toLocaleString('en-IN'), change: 'Alert', positive: lowStock === 0, subtext: 'stock ≤ 15', icon: 'Clock', tone: 'rose' },
    ];
  }, [analytics, orders, users, products]);

  const liveLowStock = useMemo(
    () =>
      products
        .filter((p) => p.stock > 0 && p.stock <= 15)
        .slice(0, 5)
        .map((p) => ({ id: p.id, name: p.name, left: p.stock, category: p.category, status: 'LOW_STOCK' })),
    [products]
  );

  const liveOutOfStock = useMemo(
    () =>
      products
        .filter((p) => p.stock === 0)
        .slice(0, 5)
        .map((p) => ({ id: p.id, name: p.name, left: 0, category: p.category, status: 'OUT_OF_STOCK' })),
    [products]
  );

  const paymentSummaryCounts = useMemo(() => {
    const counts = { successful: 0, failed: 0, pending: 0, refunded: 0 };
    payments.forEach((p) => {
      const st = String(p.status).toUpperCase();
      if (st === 'SUCCESS' || st === 'PAID') counts.successful++;
      else if (st === 'FAILED') counts.failed++;
      else counts.pending++;
    });
    return counts;
  }, [payments]);

  const activeCardMeta = ACTION_CARDS.find((c) => c.key === activeAction);

  return (
    <>
      {/* Welcome Banner */}
      <div className="adm-page-header">
        <div>
          <h1 className="adm-page-title">{t('welcomeAdmin')}, admin</h1>
          <p className="adm-page-subtitle">
            {t('adminOverviewHeading')}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="adm-btn" onClick={refreshAdminData}>
            <RefreshCw size={15} /> {t('refreshStatus')}
          </button>
          <Link to="/admin/analytics" className="adm-btn adm-btn-primary" style={{ textDecoration: 'none' }}>
            <BarChart3 size={15} /> {t('navAnalytics')}
          </Link>
        </div>
      </div>

      {/* 8 Admin Action Cards (Step 3 LMS Requirement) */}
      <section aria-label="Admin quick actions">
        <div className="adm-kpi-grid-4">
          {ACTION_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => openActionModal(card.key)}
                className="adm-kpi-card"
                style={{
                  textAlign: 'left',
                  cursor: 'pointer',
                  transition: 'transform 0.12s ease, border-color 0.15s ease',
                }}
              >
                <div className="adm-kpi-top">
                  <span style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--adm-text)' }}>
                    {card.title}
                  </span>
                  <span
                    className="adm-kpi-icon"
                    style={{ background: `${card.tone}15`, color: card.tone }}
                  >
                    <Icon size={18} />
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--adm-text-muted)' }}>
                  {card.desc}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Store KPI Cards */}
      <section className="adm-kpi-grid" aria-label="Key store metrics">
        {liveKpis.map((stat) => (
          <StatCard key={stat.id} {...stat} />
        ))}
      </section>

      {/* Revenue Analytics + Order Analytics */}
      <section className="adm-grid-2-1">
        <RevenueChart />
        <OrderStatusChart />
      </section>

      {/* Sales Analytics + Category Performance */}
      <section className="adm-grid-1-1">
        <SalesChart />
        <CategoryChart />
      </section>

      {/* Top Selling Products + Live Stock Alerts */}
      <section className="adm-grid-3-2">
        <TopProducts />
        <LowStockAlert lowStock={liveLowStock} outOfStock={liveOutOfStock} />
      </section>

      {/* Recent Live Orders */}
      <RecentOrders orders={orders} onViewOrder={(ord) => setSelectedOrder(ord)} />

      {/* Users + Payments Live Summary */}
      <section className="adm-grid-1-1">
        <div className="adm-card">
          <div className="adm-card-header">
            <div>
              <h2 className="adm-card-title">Registered Users</h2>
              <p className="adm-card-subtitle">Live customer &amp; admin accounts (passwords excluded)</p>
            </div>
            <Link to="/admin/users" className="adm-btn adm-btn-sm" style={{ textDecoration: 'none' }}>
              Manage Users
            </Link>
          </div>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>User</th>
                  <th>Role</th>
                  <th>Orders</th>
                </tr>
              </thead>
              <tbody>
                {users.slice(0, 5).map((u) => (
                  <tr key={u.id}>
                    <td className="adm-num">{u.id}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{u.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)' }}>@{u.username}</div>
                    </td>
                    <td><StatusBadge status={u.role} /></td>
                    <td className="adm-num">{u.ordersCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ marginTop: 14 }}>
            <UserGrowthChart />
          </div>
        </div>

        <div className="adm-card">
          <div className="adm-card-header">
            <div>
              <h2 className="adm-card-title">Payment Transactions</h2>
              <p className="adm-card-subtitle">Live settlement status from payments table</p>
            </div>
            <Link to="/admin/payments" className="adm-btn adm-btn-sm" style={{ textDecoration: 'none' }}>
              All Payments
            </Link>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 14 }}>
            <div style={{ padding: 10, borderRadius: 8, background: '#ecfdf5', color: '#065f46' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                <CheckCircle2 size={13} /> SUCCESS / PAID
              </div>
              <div className="adm-num" style={{ fontSize: '1.2rem', fontWeight: 800, marginTop: 2 }}>
                {paymentSummaryCounts.successful}
              </div>
            </div>
            <div style={{ padding: 10, borderRadius: 8, background: '#fffbeb', color: '#92400e' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                <Clock size={13} /> PENDING
              </div>
              <div className="adm-num" style={{ fontSize: '1.2rem', fontWeight: 800, marginTop: 2 }}>
                {paymentSummaryCounts.pending}
              </div>
            </div>
            <div style={{ padding: 10, borderRadius: 8, background: '#fef2f2', color: '#991b1b' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                <XCircle size={13} /> FAILED
              </div>
              <div className="adm-num" style={{ fontSize: '1.2rem', fontWeight: 800, marginTop: 2 }}>
                {paymentSummaryCounts.failed}
              </div>
            </div>
          </div>

          <PaymentStatusChart />
        </div>
      </section>

      {/* Reusable Modal for all 8 Admin Operations Cards */}
      <Modal
        open={Boolean(activeAction)}
        onClose={() => setActiveAction(null)}
        title={activeCardMeta?.title || 'Admin Action'}
        size="lg"
      >
        {modalFeedback && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 8,
              fontSize: '0.86rem',
              fontWeight: 600,
              background: modalFeedback.type === 'success' ? '#ecfdf5' : '#fef2f2',
              color: modalFeedback.type === 'success' ? '#047857' : '#b91c1c',
              border: `1px solid ${modalFeedback.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
            }}
          >
            {modalFeedback.text}
          </div>
        )}

        {/* 1. ADD PRODUCT */}
        {activeAction === 'ADD_PRODUCT' && (
          <form onSubmit={handleAddProductSubmit} style={{ display: 'grid', gap: 12 }}>
            <div className="adm-form-grid">
              <div className="adm-field">
                <label>Product Name *</label>
                <input
                  className="adm-input"
                  value={prodForm.name}
                  onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                  placeholder="e.g. Wireless Gaming Mouse"
                />
              </div>
              <div className="adm-field">
                <label>Category *</label>
                <select
                  className="adm-select"
                  value={prodForm.category}
                  onChange={(e) => setProdForm({ ...prodForm, category: e.target.value })}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="adm-field">
                <label>Price (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  className="adm-input"
                  value={prodForm.price}
                  onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })}
                  placeholder="1499"
                />
              </div>
              <div className="adm-field">
                <label>Stock *</label>
                <input
                  type="number"
                  className="adm-input"
                  value={prodForm.stock}
                  onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })}
                  placeholder="20"
                />
              </div>
            </div>
            <div className="adm-field">
              <label>Image Link *</label>
              <input
                className="adm-input"
                value={prodForm.imageUrl}
                onChange={(e) => setProdForm({ ...prodForm, imageUrl: e.target.value })}
                placeholder="https://images.unsplash.com/..."
              />
            </div>
            <div className="adm-field">
              <label>Description *</label>
              <textarea
                rows={3}
                className="adm-textarea"
                value={prodForm.description}
                onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                placeholder="Product features and specifications..."
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="adm-btn" onClick={() => setActiveAction(null)}>Close</button>
              <button type="submit" className="adm-btn adm-btn-primary" disabled={modalBusy}>
                {modalBusy ? 'Adding...' : 'Add Product'}
              </button>
            </div>
          </form>
        )}

        {/* 2. DELETE PRODUCT */}
        {activeAction === 'DELETE_PRODUCT' && (
          <form onSubmit={handleDeleteProductSubmit} style={{ display: 'grid', gap: 12 }}>
            <div className="adm-field">
              <label>Quick Select Product (optional)</label>
              <select
                className="adm-select"
                value={deleteProductId}
                onChange={(e) => {
                  setDeleteProductId(e.target.value);
                  setConfirmDeleteStep(false);
                }}
              >
                <option value="">-- Choose a product --</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    #{p.id} — {p.name} ({formatINR(p.price)})
                  </option>
                ))}
              </select>
            </div>
            <div className="adm-field">
              <label>Or Enter Product ID *</label>
              <input
                type="number"
                className="adm-input"
                value={deleteProductId}
                onChange={(e) => {
                  setDeleteProductId(e.target.value);
                  setConfirmDeleteStep(false);
                }}
                placeholder="e.g. 18"
              />
            </div>
            {confirmDeleteStep && (
              <div style={{ padding: 12, borderRadius: 8, background: '#fffbeb', border: '1px solid #fde68a', fontSize: '0.86rem', color: '#92400e', fontWeight: 600 }}>
                Are you sure? Deleting product #{deleteProductId} will remove it from the storefront and all customer carts while preserving historical orders.
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="adm-btn" onClick={() => setActiveAction(null)}>Close</button>
              <button type="submit" className="adm-btn adm-btn-danger" disabled={modalBusy}>
                {modalBusy ? 'Deleting...' : confirmDeleteStep ? 'Yes, Delete Product' : 'Delete Product'}
              </button>
            </div>
          </form>
        )}

        {/* 3. VIEW USER DETAILS */}
        {activeAction === 'VIEW_USER' && (
          <div style={{ display: 'grid', gap: 12 }}>
            <form onSubmit={handleViewUserSubmit} style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
              <div className="adm-field" style={{ flex: 1 }}>
                <label>User ID *</label>
                <input
                  type="number"
                  className="adm-input"
                  value={lookupUserId}
                  onChange={(e) => setLookupUserId(e.target.value)}
                  placeholder="Enter User ID (e.g. 1)"
                />
              </div>
              <button type="submit" className="adm-btn adm-btn-primary" disabled={modalBusy}>
                {modalBusy ? 'Searching...' : 'View User'}
              </button>
            </form>

            {foundUser && (
              <div className="adm-form-grid" style={{ padding: 14, borderRadius: 10, background: 'var(--adm-bg)', border: '1px solid var(--adm-border-soft)', fontSize: '0.88rem' }}>
                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--adm-text-muted)' }}>User ID</div>
                  <strong>#{foundUser.userId}</strong>
                </div>
                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--adm-text-muted)' }}>Username</div>
                  <strong>{foundUser.username}</strong>
                </div>
                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--adm-text-muted)' }}>Email</div>
                  <strong>{foundUser.email}</strong>
                </div>
                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--adm-text-muted)' }}>Role</div>
                  <div><StatusBadge status={foundUser.role} /></div>
                </div>
                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--adm-text-muted)' }}>Joining Date</div>
                  <strong>{foundUser.createdAt ? new Date(foundUser.createdAt).toLocaleString('en-IN') : '—'}</strong>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 4. MODIFY USER */}
        {activeAction === 'MODIFY_USER' && (
          <form onSubmit={handleModifyUserSubmit} style={{ display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
              <div className="adm-field" style={{ flex: 1 }}>
                <label>User ID *</label>
                <input
                  type="number"
                  className="adm-input"
                  value={modifyForm.userId}
                  onChange={(e) => setModifyForm({ ...modifyForm, userId: e.target.value })}
                  placeholder="Enter User ID (e.g. 1)"
                />
              </div>
              <button type="button" className="adm-btn" onClick={handleLoadModifyUser} disabled={modalBusy}>
                Load User
              </button>
            </div>

            <div className="adm-form-grid">
              <div className="adm-field">
                <label>Username</label>
                <input
                  className="adm-input"
                  value={modifyForm.username}
                  onChange={(e) => setModifyForm({ ...modifyForm, username: e.target.value })}
                  placeholder="Username"
                />
              </div>
              <div className="adm-field">
                <label>Email</label>
                <input
                  type="email"
                  className="adm-input"
                  value={modifyForm.email}
                  onChange={(e) => setModifyForm({ ...modifyForm, email: e.target.value })}
                  placeholder="user@example.com"
                />
              </div>
              <div className="adm-field">
                <label>Role</label>
                <select
                  className="adm-select"
                  value={modifyForm.role}
                  onChange={(e) => setModifyForm({ ...modifyForm, role: e.target.value })}
                >
                  <option value="CUSTOMER">CUSTOMER</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>
              <div className="adm-field">
                <label>Full Name (optional)</label>
                <input
                  className="adm-input"
                  value={modifyForm.fullName}
                  onChange={(e) => setModifyForm({ ...modifyForm, fullName: e.target.value })}
                  placeholder="Full name"
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="adm-btn" onClick={() => setActiveAction(null)}>Close</button>
              <button type="submit" className="adm-btn adm-btn-primary" disabled={modalBusy}>
                {modalBusy ? 'Saving...' : 'Save User Changes'}
              </button>
            </div>
          </form>
        )}

        {/* 5-8. BUSINESS REPORTS (Daily, Monthly, Yearly, Overall) */}
        {(activeAction === 'DAILY_REPORT' ||
          activeAction === 'MONTHLY_REPORT' ||
          activeAction === 'YEARLY_REPORT' ||
          activeAction === 'OVERALL_REPORT') && (
          <div style={{ display: 'grid', gap: 14 }}>
            {activeAction === 'DAILY_REPORT' && (
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                <div className="adm-field">
                  <label>Select Date</label>
                  <input
                    type="date"
                    className="adm-input"
                    value={reportDate}
                    onChange={(e) => setReportDate(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="adm-btn adm-btn-primary"
                  disabled={modalBusy}
                  onClick={() => fetchBusinessReport(() => adminApi.dailyReport(reportDate))}
                >
                  Load Daily Report
                </button>
              </div>
            )}

            {activeAction === 'MONTHLY_REPORT' && (
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                <div className="adm-field">
                  <label>Month (1-12)</label>
                  <input
                    type="number"
                    min="1"
                    max="12"
                    className="adm-input"
                    value={reportMonth}
                    onChange={(e) => setReportMonth(e.target.value)}
                  />
                </div>
                <div className="adm-field">
                  <label>Year</label>
                  <input
                    type="number"
                    className="adm-input"
                    value={reportYear}
                    onChange={(e) => setReportYear(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="adm-btn adm-btn-primary"
                  disabled={modalBusy}
                  onClick={() => fetchBusinessReport(() => adminApi.monthlyReport(reportMonth, reportYear))}
                >
                  Load Monthly Report
                </button>
              </div>
            )}

            {activeAction === 'YEARLY_REPORT' && (
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                <div className="adm-field">
                  <label>Year</label>
                  <input
                    type="number"
                    className="adm-input"
                    value={reportYear}
                    onChange={(e) => setReportYear(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="adm-btn adm-btn-primary"
                  disabled={modalBusy}
                  onClick={() => fetchBusinessReport(() => adminApi.yearlyReport(reportYear))}
                >
                  Load Yearly Report
                </button>
              </div>
            )}

            {modalBusy && (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--adm-text-muted)' }}>
                Calculating report from database...
              </div>
            )}

            {!modalBusy && reportResult && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                  <div style={{ padding: 12, borderRadius: 10, background: 'var(--adm-bg)' }}>
                    <div style={{ fontSize: '0.74rem', color: 'var(--adm-text-muted)', fontWeight: 600 }}>
                      Total Revenue ({reportResult.periodLabel})
                    </div>
                    <div className="adm-num" style={{ fontSize: '1.25rem', fontWeight: 800, marginTop: 2 }}>
                      {formatINR(reportResult.totalRevenue)}
                    </div>
                  </div>
                  <div style={{ padding: 12, borderRadius: 10, background: 'var(--adm-bg)' }}>
                    <div style={{ fontSize: '0.74rem', color: 'var(--adm-text-muted)', fontWeight: 600 }}>
                      SUCCESS Orders
                    </div>
                    <div className="adm-num" style={{ fontSize: '1.25rem', fontWeight: 800, marginTop: 2 }}>
                      {reportResult.orderCount}
                    </div>
                  </div>
                  <div style={{ padding: 12, borderRadius: 10, background: 'var(--adm-bg)' }}>
                    <div style={{ fontSize: '0.74rem', color: 'var(--adm-text-muted)', fontWeight: 600 }}>
                      Total Items Sold
                    </div>
                    <div className="adm-num" style={{ fontSize: '1.25rem', fontWeight: 800, marginTop: 2 }}>
                      {reportResult.totalItemsSold}
                    </div>
                  </div>
                </div>

                {reportResult.orderCount === 0 ? (
                  <div style={{ padding: 20, textAlign: 'center', background: 'var(--adm-bg)', borderRadius: 10, color: 'var(--adm-text-muted)', fontWeight: 600 }}>
                    No sales in this period
                  </div>
                ) : (
                  <div className="adm-table-wrap">
                    <table className="adm-table">
                      <thead>
                        <tr>
                          <th>Category</th>
                          <th>Items Sold</th>
                          <th>Revenue</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reportResult.categories.map((row) => (
                          <tr key={row.category}>
                            <td style={{ fontWeight: 600 }}>{row.category}</td>
                            <td className="adm-num">{row.itemsSold}</td>
                            <td className="adm-num">{formatINR(row.revenue)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </Modal>

      {/* Quick Order View Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Order Details — ${selectedOrder.id}` : 'Order Details'}
        footer={
          <button type="button" className="adm-btn" onClick={() => setSelectedOrder(null)}>
            Close
          </button>
        }
      >
        {selectedOrder && (
          <div style={{ display: 'grid', gap: 12, fontSize: '0.88rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '1rem' }}>{selectedOrder.customer}</div>
                <div style={{ color: 'var(--adm-text-muted)', fontSize: '0.8rem' }}>
                  {selectedOrder.customerEmail}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <StatusBadge status={selectedOrder.paymentStatus} />
                <StatusBadge status={selectedOrder.orderStatus} />
              </div>
            </div>

            <div style={{ padding: 12, borderRadius: 10, background: 'var(--adm-bg)', border: '1px solid var(--adm-border-soft)' }}>
              <div style={{ fontSize: '0.76rem', color: 'var(--adm-text-muted)', fontWeight: 700, marginBottom: 4 }}>
                SHIPPING ADDRESS
              </div>
              <div>{selectedOrder.shippingAddress}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--adm-text-muted)', marginTop: 4 }}>
                Order Date: {selectedOrder.displayDate}
              </div>
            </div>

            <table className="adm-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Qty</th>
                  <th>Price</th>
                </tr>
              </thead>
              <tbody>
                {selectedOrder.items.map((it, i) => (
                  <tr key={i}>
                    <td>{it.name}</td>
                    <td className="adm-num">{it.qty}</td>
                    <td className="adm-num">{formatINR(it.price * it.qty)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1rem', paddingTop: 6, borderTop: '1px solid var(--adm-border)' }}>
              <span>Total Amount</span>
              <span className="adm-num">{formatINR(selectedOrder.amount)}</span>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
