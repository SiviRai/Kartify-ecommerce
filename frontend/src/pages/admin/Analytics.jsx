import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { formatINR } from '../../utils/currency';
import StatCard from '../../components/admin/StatCard';
import RevenueChart from '../../components/admin/RevenueChart';
import SalesChart from '../../components/admin/SalesChart';
import OrderStatusChart from '../../components/admin/OrderStatusChart';
import CategoryChart from '../../components/admin/CategoryChart';
import TopProducts from '../../components/admin/TopProducts';
import UserGrowthChart from '../../components/admin/UserGrowthChart';
import PaymentStatusChart from '../../components/admin/PaymentStatusChart';

export default function Analytics() {
  const { analytics, orders, users, products, notify } = useAdmin();
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (fromDate && o.date && o.date < fromDate) return false;
      if (toDate && o.date && o.date > toDate) return false;
      return true;
    });
  }, [orders, fromDate, toDate]);

  const liveStats = useMemo(() => {
    const rev = Number(analytics?.totalRevenue ?? 0);
    const totalOrders = Number(analytics?.totalOrders ?? orders.length);
    const totalUsers = Number(analytics?.totalUsers ?? users.length);
    const productsSold = Number(analytics?.productsSold ?? 0);

    return [
      {
        id: 'revenue',
        label: 'Total Revenue',
        value: formatINR(rev),
        change: 'Live DB',
        positive: true,
        subtext: 'confirmed orders',
        icon: 'IndianRupee',
        tone: 'indigo',
      },
      {
        id: 'orders',
        label: 'Total Orders',
        value: totalOrders.toLocaleString('en-IN'),
        change: `${analytics?.deliveredOrders ?? 0} delivered`,
        positive: true,
        subtext: `${analytics?.activeOrders ?? 0} active`,
        icon: 'ShoppingBag',
        tone: 'blue',
      },
      {
        id: 'users',
        label: 'Registered Users',
        value: totalUsers.toLocaleString('en-IN'),
        change: `${analytics?.totalCustomers ?? 0} customers`,
        positive: true,
        subtext: `${products.length} catalog SKUs`,
        icon: 'Users',
        tone: 'emerald',
      },
      {
        id: 'sold',
        label: 'Products Sold',
        value: productsSold.toLocaleString('en-IN'),
        change: `${analytics?.cancelledOrders ?? 0} cancelled`,
        positive: true,
        subtext: 'units fulfilled',
        icon: 'TrendingUp',
        tone: 'amber',
      },
    ];
  }, [analytics, orders.length, users.length, products.length]);

  const handleExportCsv = () => {
    const headers = ['OrderID', 'Customer', 'AmountINR', 'PaymentStatus', 'OrderStatus', 'Date'];
    const rows = filteredOrders.map((o) => [
      o.id,
      `"${String(o.customer || '').replace(/"/g, '""')}"`,
      o.amount,
      o.paymentStatus,
      o.orderStatus,
      o.date || o.displayDate || '',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kartify-orders-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${filteredOrders.length} real order row(s) to CSV`);
  };

  const userGrowthInfo = analytics?.userGrowth || {};
  const payInfo = analytics?.paymentAnalytics || {};

  return (
    <>
      <div className="adm-page-header">
        <div>
          <h1 className="adm-page-title">Business Analytics</h1>
          <p className="adm-page-subtitle">
            100% live MySQL revenue, sales, order, customer growth, product, and payment reports.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--adm-text-muted)' }}>
              From:
            </label>
            <input
              type="date"
              className="adm-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--adm-text-muted)' }}>
              To:
            </label>
            <input
              type="date"
              className="adm-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
          <button type="button" className="adm-btn adm-btn-primary" onClick={handleExportCsv}>
            <Download size={15} /> Export Real CSV ({filteredOrders.length})
          </button>
        </div>
      </div>

      {/* Live Summary KPI Cards */}
      <section className="adm-kpi-grid-4">
        {liveStats.map((stat) => (
          <StatCard key={stat.id} {...stat} />
        ))}
      </section>

      {/* Revenue + Sales */}
      <section className="adm-grid-1-1">
        <RevenueChart defaultRange="30 Days" />
        <SalesChart defaultPeriod="Monthly" />
      </section>

      {/* Order + Category */}
      <section className="adm-grid-1-1">
        <OrderStatusChart />
        <CategoryChart />
      </section>

      {/* Product Performance */}
      <TopProducts />

      {/* User Growth + Payment Analytics */}
      <section className="adm-grid-1-1">
        <div className="adm-card">
          <div className="adm-card-header">
            <div>
              <h2 className="adm-card-title">User Growth</h2>
              <p className="adm-card-subtitle">
                {Number(userGrowthInfo.newUsersThisMonth || 0).toLocaleString('en-IN')} new user(s) this month ({Number(userGrowthInfo.activeUsers || 0).toLocaleString('en-IN')} active buyers)
              </p>
            </div>
          </div>
          <UserGrowthChart />
        </div>

        <div className="adm-card">
          <div className="adm-card-header">
            <div>
              <h2 className="adm-card-title">Payment Analytics</h2>
              <p className="adm-card-subtitle">
                {Number(payInfo.successful || 0).toLocaleString('en-IN')} paid/success, {Number(payInfo.pending || 0)} pending/COD &amp; {Number(payInfo.failed || 0)} failed
              </p>
            </div>
          </div>
          <PaymentStatusChart />
        </div>
      </section>
    </>
  );
}
