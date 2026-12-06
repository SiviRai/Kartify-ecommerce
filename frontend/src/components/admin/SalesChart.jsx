import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAdmin } from '../../context/AdminContext';

const FILTERS = ['Daily', 'Monthly', 'Yearly'];

const EMPTY_PERIOD = {
  summary: { totalOrders: 0, unitsSold: 0 },
  series: [],
};

export default function SalesChart({ defaultPeriod = 'Daily' }) {
  const { analytics } = useAdmin();
  const [period, setPeriod] = useState(defaultPeriod === 'Weekly' ? 'Daily' : defaultPeriod);

  const current = useMemo(() => {
    const map = analytics?.salesByPeriod;
    if (map && map[period]) {
      return map[period];
    }
    return EMPTY_PERIOD;
  }, [analytics, period]);

  return (
    <div className="adm-card">
      <div className="adm-card-header">
        <div>
          <h2 className="adm-card-title">Sales Analytics</h2>
          <p className="adm-card-subtitle">
            Real orders &amp; units sold across active timeframes
          </p>
        </div>
        <div className="adm-pills" role="tablist" aria-label="Sales frequency">
          {FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              className={`adm-pill-btn ${period === item ? 'active' : ''}`}
              onClick={() => setPeriod(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
          gap: 10,
          marginBottom: 16,
          padding: '10px 12px',
          background: 'var(--adm-bg)',
          borderRadius: 10,
          border: '1px solid var(--adm-border-soft)',
        }}
      >
        <div>
          <div style={{ fontSize: '0.72rem', color: 'var(--adm-text-muted)', fontWeight: 600 }}>Orders ({period})</div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800 }} className="adm-num">
            {Number(current.summary.totalOrders || 0).toLocaleString('en-IN')}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.72rem', color: 'var(--adm-text-muted)', fontWeight: 600 }}>Units Sold</div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800 }} className="adm-num">
            {Number(current.summary.unitsSold || 0).toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      <div style={{ width: '100%', height: 245 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={current.series} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
            <Tooltip
              formatter={(value, name) => [value, name === 'units' ? 'Units Sold' : 'Orders']}
              contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 13 }}
            />
            <Bar dataKey="units" name="units" fill="#0ea5e9" radius={[6, 6, 0, 0]} maxBarSize={36} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
