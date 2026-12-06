import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  ExternalLink,
  FolderTree,
  IndianRupee,
  LogOut,
  Package,
  PackageCheck,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  Truck,
  Users,
} from 'lucide-react';
import { sellerApi } from '../api/client';
import { useApp } from '../context/AppContext';

const NEXT_STAGE_LABEL = {
  ORDER_CONFIRMED: 'Mark Packed',
  PRODUCT_PACKED: 'Mark Shipped',
  SHIPPED: 'Out for Delivery',
  OUT_FOR_DELIVERY: 'Mark Delivered',
};

const TAB_TITLES = {
  overview: 'Dashboard Overview',
  orders: 'Order Fulfillment',
  products: 'Catalog & Inventory',
  categories: 'Categories',
  users: 'Registered Customers',
};

export default function SellerPage() {
  const { user, token, logout, showToast } = useApp();
  const navigate = useNavigate();

  const [tab, setTab] = useState('overview');
  const [analytics, setAnalytics] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [orderFilter, setOrderFilter] = useState('ALL');
  const [orderSearch, setOrderSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [edits, setEdits] = useState({});

  const [newProd, setNewProd] = useState({
    name: '',
    brand: '',
    category: 'Electronics',
    price: '',
    mrp: '',
    stock: '25',
    imageUrl: '',
    description: '',
    highlights: '1 Year Warranty|Fast Shipping|7-Day Replacement',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [stats, ord, prods, usr] = await Promise.all([
        sellerApi.analytics(),
        sellerApi.orders(),
        sellerApi.products(),
        sellerApi.users(),
      ]);
      setAnalytics(stats);
      setOrders(ord);
      setProducts(prods);
      setUsers(usr);
      const map = {};
      prods.forEach((p) => {
        map[p.id] = { price: String(p.price), stock: String(p.stock) };
      });
      setEdits(map);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (!token) {
      navigate('/admin/login');
      return;
    }
    if (user?.role === 'ADMIN') {
      loadData();
    } else {
      setLoading(false);
    }
  }, [token, user, navigate, loadData]);

  const handleAdvanceStatus = async (orderId, explicitStatus) => {
    try {
      const updated = await sellerApi.updateOrderStatus(
        orderId,
        explicitStatus ? { status: explicitStatus } : {}
      );
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      const stats = await sellerApi.analytics();
      setAnalytics(stats);
      showToast(`Order #${updated.orderNumber} → ${updated.orderStatus.replaceAll('_', ' ')}`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    try {
      const created = await sellerApi.createProduct(newProd);
      setProducts((prev) => [created, ...prev]);
      setEdits((prev) => ({
        ...prev,
        [created.id]: { price: String(created.price), stock: String(created.stock) },
      }));
      setNewProd({
        name: '',
        brand: '',
        category: analytics?.categorySummary?.[0]?.category || 'Electronics',
        price: '',
        mrp: '',
        stock: '25',
        imageUrl: '',
        description: '',
        highlights: '1 Year Warranty|Fast Shipping|7-Day Replacement',
      });
      setShowAddProduct(false);
      const stats = await sellerApi.analytics();
      setAnalytics(stats);
      showToast('Product published to store');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveProductEdit = async (productId, overrideStock) => {
    const draft = edits[productId];
    if (!draft && overrideStock === undefined) return;
    try {
      const payload =
        overrideStock !== undefined
          ? { stock: overrideStock }
          : { price: Number(draft.price), stock: Number(draft.stock) };
      const updated = await sellerApi.updateProduct(productId, payload);
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setEdits((prev) => ({
        ...prev,
        [updated.id]: { price: String(updated.price), stock: String(updated.stock) },
      }));
      const stats = await sellerApi.analytics();
      setAnalytics(stats);
      showToast(`Updated "${updated.name}"`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteProduct = async (product) => {
    try {
      await sellerApi.deleteProduct(product.id);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      const stats = await sellerApi.analytics();
      setAnalytics(stats);
      showToast(`Removed "${product.name}" from store`, 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      await sellerApi.createCategory(newCategoryName.trim());
      setNewCategoryName('');
      const stats = await sellerApi.analytics();
      setAnalytics(stats);
      showToast('Category added');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (user?.role !== 'ADMIN') {
    return (
      <div className="container page-section" style={{ maxWidth: 500, paddingTop: 48 }}>
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <ShieldCheck size={42} color="var(--brand)" style={{ marginBottom: 10 }} />
          <h2>Admin Access Required</h2>
          <p style={{ color: 'var(--muted)', margin: '8px 0 18px', fontSize: '0.9rem' }}>
            Please sign in with an Admin account to access Kartify Seller Central.
          </p>
          <Link to="/admin/login" className="btn btn-primary">
            Go to Admin Sign In
          </Link>
        </div>
      </div>
    );
  }

  const filteredOrders = orders.filter((o) => {
    const matchesStatus = orderFilter === 'ALL' || o.orderStatus === orderFilter;
    const q = orderSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      o.orderNumber.toLowerCase().includes(q) ||
      o.deliveryName.toLowerCase().includes(q) ||
      o.deliveryPhone.includes(q);
    return matchesStatus && matchesSearch;
  });

  const filteredProducts = products.filter((p) => {
    const q = productSearch.trim().toLowerCase();
    return (
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  });

  const lowStockProducts = products.filter((p) => p.stock <= 15);
  const categoriesList = analytics?.categorySummary || [];
  const totalOrdersCount = Math.max(1, analytics?.totalOrders || 1);
  const totalRevAmount = Math.max(1, Number(analytics?.totalRevenue || 1));

  const navItems = [
    { id: 'overview', label: 'Dashboard', icon: BarChart3 },
    { id: 'orders', label: 'Orders', icon: PackageCheck, count: analytics?.activeOrders || 0 },
    { id: 'products', label: 'Products', icon: Package, count: products.length },
    { id: 'categories', label: 'Categories', icon: FolderTree, count: categoriesList.length },
    { id: 'users', label: 'Customers', icon: Users, count: users.length },
  ];

  return (
    <div className="admin-shell">
      {/* Desktop Left Sidebar */}
      <aside className="admin-sidebar">
        <div>
          <div className="admin-brand">
            <span className="brand-mark">K</span>
            <div>
              <div style={{ color: '#fff', fontWeight: 800, fontSize: '1rem', lineHeight: 1.2 }}>
                Kartify
              </div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: 600 }}>
                Seller Central
              </div>
            </div>
          </div>

          <nav style={{ display: 'grid', gap: 4 }}>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`admin-nav-btn ${tab === item.id ? 'active' : ''}`}
                  onClick={() => setTab(item.id)}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span className="admin-nav-count">{item.count}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div style={{ borderTop: '1px solid #1e293b', paddingTop: 14, display: 'grid', gap: 6 }}>
          <Link to="/" className="admin-nav-btn" style={{ color: '#93c5fd' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <ExternalLink size={16} />
              <span>View Storefront</span>
            </span>
          </Link>
          <button
            type="button"
            className="admin-nav-btn"
            style={{ color: '#fca5a5' }}
            onClick={async () => {
              await logout();
              navigate('/admin/login');
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <LogOut size={16} />
              <span>Sign Out</span>
            </span>
          </button>
        </div>
      </aside>

      {/* Main Operations Workspace */}
      <div className="admin-main">
        <header className="admin-topbar">
          <div>
            <h1 style={{ fontSize: '1.15rem', fontWeight: 800 }}>{TAB_TITLES[tab]}</h1>
            <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
              Signed in as <strong>{user.username}</strong> • ADMIN
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={loadData}>
              <RefreshCw size={14} /> Refresh
            </button>
            <Link to="/" className="btn btn-outline btn-sm">
              <ExternalLink size={14} /> Storefront
            </Link>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setTab('products');
                setShowAddProduct(true);
              }}
            >
              <Plus size={14} /> Add Product
            </button>
          </div>
        </header>

        {/* Mobile Tabs */}
        <div className="admin-mobile-tabs">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`btn btn-sm ${tab === item.id ? 'btn-primary' : 'btn-outline'}`}
              style={{ whiteSpace: 'nowrap' }}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="admin-content">
          {loading ? (
            <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--muted)' }}>
              Loading operations data...
            </div>
          ) : tab === 'overview' ? (
            <>
              {/* 4 KPI Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14, marginBottom: 18 }}>
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600 }}>Gross Revenue</span>
                    <IndianRupee size={18} color="var(--green)" />
                  </div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: 6 }} className="tabular">
                    ₹{Number(analytics?.totalRevenue || 0).toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--muted)', marginTop: 4 }}>
                    Across {analytics?.totalOrders || 0} total orders
                  </div>
                </div>

                <div className="card" style={{ cursor: 'pointer' }} onClick={() => setTab('orders')}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600 }}>Pending Fulfillment</span>
                    <Truck size={18} color="var(--cta)" />
                  </div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: 6 }} className="tabular">
                    {analytics?.activeOrders || 0}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--green)', fontWeight: 600, marginTop: 4 }}>
                    {analytics?.deliveredOrders || 0} completed deliveries
                  </div>
                </div>

                <div className="card" style={{ cursor: 'pointer' }} onClick={() => setTab('products')}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600 }}>Inventory Alerts</span>
                    <AlertTriangle size={18} color={analytics?.lowStockCount > 0 ? 'var(--cta)' : 'var(--muted)'} />
                  </div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: 6 }} className="tabular">
                    {analytics?.lowStockCount || 0}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--muted)', marginTop: 4 }}>
                    {products.length} active SKUs
                  </div>
                </div>

                <div className="card" style={{ cursor: 'pointer' }} onClick={() => setTab('users')}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600 }}>Customers</span>
                    <Users size={18} color="var(--brand)" />
                  </div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: 6 }} className="tabular">
                    {analytics?.totalCustomers || 0}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--muted)', marginTop: 4 }}>
                    Registered buyer accounts
                  </div>
                </div>
              </div>

              {/* Pipeline + Payment Analytics */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16, marginBottom: 18 }}>
                <div className="card">
                  <h2 style={{ fontSize: '1rem', marginBottom: 14 }}>Order Fulfillment Pipeline</h2>
                  <div style={{ display: 'grid', gap: 12 }}>
                    {Object.entries(analytics?.statusBreakdown || {}).map(([stage, count]) => {
                      const pct = Math.round((count / totalOrdersCount) * 100);
                      return (
                        <div key={stage}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                            <span style={{ fontWeight: 600 }}>{stage.replaceAll('_', ' ')}</span>
                            <span className="tabular" style={{ color: 'var(--muted)' }}>
                              {count} ({pct}%)
                            </span>
                          </div>
                          <div className="progress-track">
                            <div
                              className="progress-fill"
                              style={{
                                width: `${pct}%`,
                                background:
                                  stage === 'DELIVERED'
                                    ? 'var(--green)'
                                    : stage === 'CANCELLED'
                                    ? 'var(--danger)'
                                    : 'var(--brand)',
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="card">
                  <h2 style={{ fontSize: '1rem', marginBottom: 14 }}>Revenue by Payment Method</h2>
                  <div style={{ display: 'grid', gap: 12 }}>
                    {(analytics?.paymentSummary || []).map((pm) => {
                      const pct = Math.round((Number(pm.revenue) / totalRevAmount) * 100);
                      return (
                        <div key={pm.method}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                            <span style={{ fontWeight: 600 }}>{pm.method.replaceAll('_', ' ')}</span>
                            <span className="tabular" style={{ fontWeight: 700 }}>
                              ₹{Number(pm.revenue).toLocaleString('en-IN')} ({pm.count})
                            </span>
                          </div>
                          <div className="progress-track">
                            <div className="progress-fill" style={{ width: `${pct}%`, background: '#0f172a' }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Action Queues */}
              <div className="two-col-layout">
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <h2 style={{ fontSize: '1rem' }}>Action Required: Pending Orders</h2>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setTab('orders')}>
                      All Orders
                    </button>
                  </div>
                  {orders.filter((o) => o.orderStatus !== 'DELIVERED' && o.status !== 'FAILED').length === 0 ? (
                    <p style={{ color: 'var(--muted)', fontSize: '0.88rem' }}>All active orders are delivered.</p>
                  ) : (
                    <div style={{ display: 'grid', gap: 10 }}>
                      {orders
                        .filter((o) => o.orderStatus !== 'DELIVERED' && o.status !== 'FAILED')
                        .slice(0, 6)
                        .map((order) => (
                          <div
                            key={order.id}
                            style={{
                              padding: 12,
                              borderRadius: 8,
                              border: '1px solid var(--border)',
                              display: 'flex',
                              flexWrap: 'wrap',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 10,
                            }}
                          >
                            <div>
                              <strong className="tabular">#{order.orderNumber}</strong> •{' '}
                              <span className="tabular">₹{Number(order.totalAmount).toLocaleString('en-IN')}</span>
                              <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                                {order.deliveryName} • {order.orderStatus.replaceAll('_', ' ')}
                              </div>
                            </div>
                            {NEXT_STAGE_LABEL[order.orderStatus] && (
                              <button
                                type="button"
                                className="btn btn-orange btn-sm"
                                onClick={() => handleAdvanceStatus(order.id)}
                              >
                                {NEXT_STAGE_LABEL[order.orderStatus]} <ArrowRight size={14} />
                              </button>
                            )}
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                <div className="card">
                  <h2 style={{ fontSize: '1rem', marginBottom: 12 }}>Low Stock Watchlist (≤ 15 units)</h2>
                  {lowStockProducts.length === 0 ? (
                    <p style={{ color: 'var(--muted)', fontSize: '0.88rem' }}>All products have healthy stock levels.</p>
                  ) : (
                    <div style={{ display: 'grid', gap: 10 }}>
                      {lowStockProducts.map((p) => (
                        <div
                          key={p.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 10,
                            paddingBottom: 8,
                            borderBottom: '1px solid var(--border)',
                          }}
                        >
                          <div>
                            <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>{p.name}</div>
                            <span className="badge badge-amber tabular">{p.stock} left</span>
                          </div>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => handleSaveProductEdit(p.id, p.stock + 20)}
                          >
                            +20 Stock
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : tab === 'orders' ? (
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: 16, borderBottom: '1px solid var(--border)', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>
                <input
                  className="text-input"
                  style={{ maxWidth: 320 }}
                  placeholder="Search Order ID, customer, or phone..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                />
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {['ALL', 'ORDER_CONFIRMED', 'PRODUCT_PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`btn btn-sm ${orderFilter === st ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => setOrderFilter(st)}
                    >
                      {st === 'ALL' ? 'All' : st.replaceAll('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="admin-table" style={{ minWidth: 880 }}>
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Customer</th>
                      <th>Items</th>
                      <th>Payment</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((order) => {
                      const isCancelled = order.status === 'FAILED';
                      const nextAction = NEXT_STAGE_LABEL[order.orderStatus];
                      return (
                        <tr key={order.id}>
                          <td>
                            <strong className="tabular">#{order.orderNumber}</strong>
                            <div style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                              {new Date(order.createdAt).toLocaleDateString()}
                            </div>
                          </td>
                          <td>
                            <strong>{order.deliveryName}</strong>
                            <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
                              {order.deliveryPhone}
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--muted)', maxWidth: 220 }}>
                              {order.deliveryAddressText}
                            </div>
                          </td>
                          <td style={{ maxWidth: 220 }}>
                            {order.items?.map((i) => `${i.productName} (×${i.quantity})`).join(', ')}
                          </td>
                          <td>
                            <span className="badge badge-blue">
                              {order.paymentMethod?.replaceAll('_', ' ')}
                            </span>
                            <div style={{ fontSize: '0.74rem', color: 'var(--muted)', marginTop: 3 }}>
                              {order.paymentStatus}
                            </div>
                          </td>
                          <td className="tabular">
                            <strong>₹{Number(order.totalAmount).toLocaleString('en-IN')}</strong>
                          </td>
                          <td>
                            {isCancelled ? (
                              <span className="badge badge-red">CANCELLED</span>
                            ) : (
                              <span className={`badge ${order.orderStatus === 'DELIVERED' ? 'badge-green' : 'badge-purple'}`}>
                                {order.orderStatus.replaceAll('_', ' ')}
                              </span>
                            )}
                          </td>
                          <td>
                            {!isCancelled && nextAction ? (
                              <button
                                type="button"
                                className="btn btn-orange btn-sm"
                                onClick={() => handleAdvanceStatus(order.id)}
                              >
                                {nextAction} <ArrowRight size={13} />
                              </button>
                            ) : (
                              <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === 'products' ? (
            <div style={{ display: 'grid', gap: 16 }}>
              {showAddProduct && (
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <h2 style={{ fontSize: '1.04rem' }}>Publish New Product</h2>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowAddProduct(false)}>
                      Close
                    </button>
                  </div>
                  <form onSubmit={handleCreateProduct} style={{ display: 'grid', gap: 10 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                      <input
                        className="text-input"
                        placeholder="Product Name"
                        value={newProd.name}
                        onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                        required
                      />
                      <input
                        className="text-input"
                        placeholder="Brand"
                        value={newProd.brand}
                        onChange={(e) => setNewProd({ ...newProd, brand: e.target.value })}
                        required
                      />
                      <select
                        className="select-input"
                        value={newProd.category}
                        onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
                      >
                        {categoriesList.map((c) => (
                          <option key={c.category} value={c.category}>
                            {c.category}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
                      <input
                        className="text-input"
                        type="number"
                        placeholder="Selling Price (₹)"
                        value={newProd.price}
                        onChange={(e) => setNewProd({ ...newProd, price: e.target.value })}
                        required
                      />
                      <input
                        className="text-input"
                        type="number"
                        placeholder="MRP (₹)"
                        value={newProd.mrp}
                        onChange={(e) => setNewProd({ ...newProd, mrp: e.target.value })}
                      />
                      <input
                        className="text-input"
                        type="number"
                        placeholder="Stock Quantity"
                        value={newProd.stock}
                        onChange={(e) => setNewProd({ ...newProd, stock: e.target.value })}
                        required
                      />
                      <input
                        className="text-input"
                        placeholder="Image URLs (comma-separated)"
                        value={newProd.imageUrl}
                        onChange={(e) => setNewProd({ ...newProd, imageUrl: e.target.value })}
                      />
                    </div>
                    <textarea
                      className="text-input"
                      rows={2}
                      placeholder="Product description..."
                      value={newProd.description}
                      onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
                    />
                    <div>
                      <button type="submit" className="btn btn-primary">
                        Publish to Catalog
                      </button>
                    </div>
                  </form>
                </div>
              )}

              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ padding: 16, borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <input
                    className="text-input"
                    style={{ maxWidth: 300 }}
                    placeholder="Search inventory by name, brand, or category..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                  />
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowAddProduct((v) => !v)}>
                    <Plus size={14} /> {showAddProduct ? 'Hide Form' : 'Add New Product'}
                  </button>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table className="admin-table" style={{ minWidth: 820 }}>
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Category</th>
                        <th>Price (₹)</th>
                        <th>Stock</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.map((p) => {
                        const draft = edits[p.id] || { price: String(p.price), stock: String(p.stock) };
                        return (
                          <tr key={p.id}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <img
                                  src={p.imageUrl}
                                  alt={p.name}
                                  style={{ width: 44, height: 44, borderRadius: 6, objectFit: 'cover', border: '1px solid var(--border)' }}
                                />
                                <div>
                                  <strong style={{ fontSize: '0.86rem' }}>{p.name}</strong>
                                  <div style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                                    #{p.id} • {p.brand}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td>
                              <span className="badge badge-blue">{p.category}</span>
                            </td>
                            <td>
                              <input
                                className="text-input"
                                type="number"
                                style={{ width: 96, padding: '6px 8px' }}
                                value={draft.price}
                                onChange={(e) =>
                                  setEdits((prev) => ({
                                    ...prev,
                                    [p.id]: { ...draft, price: e.target.value },
                                  }))
                                }
                              />
                            </td>
                            <td>
                              <input
                                className="text-input"
                                type="number"
                                style={{ width: 78, padding: '6px 8px' }}
                                value={draft.stock}
                                onChange={(e) =>
                                  setEdits((prev) => ({
                                    ...prev,
                                    [p.id]: { ...draft, stock: e.target.value },
                                  }))
                                }
                              />
                            </td>
                            <td>
                              {p.stock <= 0 ? (
                                <span className="badge badge-red">Out of Stock</span>
                              ) : p.stock <= 15 ? (
                                <span className="badge badge-amber">Low Stock</span>
                              ) : (
                                <span className="badge badge-green">In Stock</span>
                              )}
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: 6 }}>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => handleSaveProductEdit(p.id)}
                                >
                                  <Save size={13} /> Save
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  onClick={() => handleDeleteProduct(p)}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : tab === 'categories' ? (
            <div className="two-col-layout">
              <div className="card">
                <h2 style={{ fontSize: '1.04rem', marginBottom: 12 }}>Create New Category</h2>
                <form onSubmit={handleCreateCategory} style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="text-input"
                    placeholder="e.g. Books & Stationery"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    required
                  />
                  <button type="submit" className="btn btn-primary" style={{ whiteSpace: 'nowrap' }}>
                    Add Category
                  </button>
                </form>
              </div>

              <div className="card">
                <h2 style={{ fontSize: '1.04rem', marginBottom: 12 }}>Active Store Categories ({categoriesList.length})</h2>
                <div style={{ display: 'grid', gap: 8 }}>
                  {categoriesList.map((c) => (
                    <div
                      key={c.category}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 12px',
                        borderRadius: 8,
                        border: '1px solid var(--border)',
                      }}
                    >
                      <strong>{c.category}</strong>
                      <span className="badge badge-blue tabular">{c.productCount} products</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' }}>
                <table className="admin-table" style={{ minWidth: 720 }}>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Username</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Role</th>
                      <th>Orders</th>
                      <th>Total Spent</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.userId}>
                        <td><strong>{u.fullName}</strong></td>
                        <td style={{ color: 'var(--muted)' }}>@{u.username}</td>
                        <td>{u.email}</td>
                        <td className="tabular">{u.phone}</td>
                        <td>
                          <span className={`badge ${u.role === 'ADMIN' ? 'badge-blue' : 'badge-green'}`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="tabular">{u.orderCount}</td>
                        <td className="tabular">
                          <strong>₹{Number(u.totalSpent || 0).toLocaleString('en-IN')}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
