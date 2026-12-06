import React, { useMemo } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useAdmin } from '../../context/AdminContext';

const STATUS_META = [
  { key: 'ORDER_CONFIRMED', name: 'Confirmed', color: '#2563eb' },
  { key: 'PRODUCT_PACKED', name: 'Packed', color: '#7c3aed' },
  { key: 'SHIPPED', name: 'Shipped', color: '#0284c7' },
  { key: 'OUT_FOR_DELIVERY', name: 'Out for Delivery', color: '#d97706' },
  { key: 'DELIVERED', name: 'Delivered', color: '#059669' },
  { key: 'CANCELLED', name: 'Cancelled', color: '#dc2626' },
  { key: 'RETURNED', name: 'Returned', color: '#64748b' },
];

export default function OrderStatusChart({ data }) {
  const { analytics, orders } = useAdmin();

  const chartData = useMemo(() => {
    if (Array.isArray(data) && data.length > 0) return data;
    const breakdown = analytics?.statusBreakdown;
    if (breakdown) {
      return STATUS_META.map((m) => ({
        ...m,
        value: Number(breakdown[m.key] || 0),
      }));
    }
    const counts = {};
    orders.forEach((o) => {
      counts[o.orderStatus] = (counts[o.orderStatus] || 0) + 1;
    });
    return STATUS_META.map((m) => ({ ...m, value: counts[m.key] || 0 }));
  }, [data, analytics, orders]);

  const totalOrders = chartData.reduce((sum, item) => sum + item.value, 0);
  const nonZero = chartData.filter((d) => d.value > 0);

  return (
    <div className="adm-card" style={{ display: 'flex', flexDirection: 'column' }}>
      <div className="adm-card-header" style={{ marginBottom: 8 }}>
        <div>
          <h2 className="adm-card-title">Order Analytics</h2>
          <p className="adm-card-subtitle">Live status distribution across MySQL orders</p>
        </div>
      </div>

      <div className="adm-donut-wrap">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={nonZero.length > 0 ? nonZero : [{ key: 'EMPTY', name: 'No Orders', value: 1, color: '#e2e8f0' }]}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={64}
              outerRadius={94}
              paddingAngle={2}
            >
              {(nonZero.length > 0 ? nonZero : [{ key: 'EMPTY', color: '#e2e8f0' }]).map((entry) => (
                <Cell key={entry.key} fill={entry.color} stroke="none" />
              ))}
            </Pie>
            <Tooltip
              formatter={(val, name) => [nonZero.length > 0 ? val.toLocaleString('en-IN') : 0, name]}
              contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 13 }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="adm-donut-center">
          <span style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', fontWeight: 600 }}>
            Total Orders
          </span>
          <span style={{ fontSize: '1.45rem', fontWeight: 800 }} className="adm-num">
            {totalOrders.toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: '8px 14px',
          marginTop: 8,
        }}
      >
        {chartData.map((item) => (
          <div
            key={item.key}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '0.8rem',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: 'var(--adm-text-muted)' }}>
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 99,
                  background: item.color,
                  flexShrink: 0,
                }}
              />
              {item.name}
            </span>
            <strong className="adm-num">{item.value.toLocaleString('en-IN')}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
