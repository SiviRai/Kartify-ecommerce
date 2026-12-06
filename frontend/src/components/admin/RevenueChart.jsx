import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAdmin } from '../../context/AdminContext';
import { formatINR } from '../../utils/currency';

const FILTERS = ['Today', '7 Days', '30 Days', 'This Year'];

const EMPTY_BUCKET = {
  summary: { revenue: 0, growth: '0%', positive: true, avgOrderValue: 0, ordersCount: 0 },
  series: [],
};

export default function RevenueChart({ defaultRange = '7 Days' }) {
  const { analytics } = useAdmin();
  const [range, setRange] = useState(defaultRange);

  const current = useMemo(() => {
    const map = analytics?.revenueByPeriod;
    if (map && map[range]) {
      return map[range];
    }
    return EMPTY_BUCKET;
  }, [analytics, range]);

  return (
    <div className="adm-card">
      <div className="adm-card-header">
        <div>
          <h2 className="adm-card-title">Revenue Analytics</h2>
          <p className="adm-card-subtitle">
            Live gross store revenue, orders count, and average order value from MySQL
          </p>
        </div>
        <div className="adm-pills" role="tablist" aria-label="Revenue timeframe">
          {FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              className={`adm-pill-btn ${range === item ? 'active' : ''}`}
              onClick={() => setRange(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: 12,
          marginBottom: 18,
          padding: '12px 14px',
          background: 'var(--adm-bg)',
          borderRadius: 10,
          border: '1px solid var(--adm-border-soft)',
        }}
      >
        <div>
          <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', fontWeight: 600 }}>
            Revenue ({range})
          </div>
          <div style={{ fontSize: '1.2rem', fontWeight: 800, marginTop: 2 }} className="adm-num">
            {formatINR(current.summary.revenue)}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', fontWeight: 600 }}>
            Orders ({range})
          </div>
          <div style={{ fontSize: '1.2rem', fontWeight: 800, marginTop: 2, color: '#059669' }} className="adm-num">
            {Number(current.summary.ordersCount || 0).toLocaleString('en-IN')}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', fontWeight: 600 }}>
            Average Order Value
          </div>
          <div style={{ fontSize: '1.2rem', fontWeight: 800, marginTop: 2 }} className="adm-num">
            {formatINR(current.summary.avgOrderValue)}
          </div>
        </div>
      </div>

      <div style={{ width: '100%', height: 280 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={current.series} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 12, fill: '#64748b' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 12, fill: '#64748b' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => (v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : `₹${v}`)}
            />
            <Tooltip
              formatter={(value) => [formatINR(value), 'Revenue']}
              contentStyle={{
                borderRadius: 10,
                border: '1px solid #e2e8f0',
                fontSize: 13,
                boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
              }}
            />
            <Area
              type="monotone"
              dataKey="revenue"
              stroke="#2563eb"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#revGrad)"
              activeDot={{ r: 5 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
