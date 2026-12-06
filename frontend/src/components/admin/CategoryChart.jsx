import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAdmin } from '../../context/AdminContext';
import { formatINR } from '../../utils/currency';

const PALETTE = ['#2563eb', '#0ea5e9', '#7c3aed', '#059669', '#d97706', '#dc2626', '#0f766e'];

export default function CategoryChart({ data }) {
  const { analytics } = useAdmin();

  const chartData = useMemo(() => {
    const raw = Array.isArray(data) ? data : (analytics?.categoryPerformance || []);
    return raw.map((item, idx) => ({
      name: item.name || item.category,
      share: Number(item.value ?? item.share ?? 0),
      revenue: Number(item.revenue || 0),
      unitsSold: Number(item.unitsSold || 0),
      color: item.color || PALETTE[idx % PALETTE.length],
    }));
  }, [data, analytics]);

  return (
    <div className="adm-card">
      <div className="adm-card-header">
        <div>
          <h2 className="adm-card-title">Category Performance</h2>
          <p className="adm-card-subtitle">Live revenue share contribution by catalog category</p>
        </div>
      </div>

      <div style={{ width: '100%', height: 245 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 4, right: 24, left: 10, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
            <XAxis
              type="number"
              domain={[0, 100]}
              tickFormatter={(v) => `${v}%`}
              tick={{ fontSize: 12, fill: '#64748b' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={115}
              tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              formatter={(value, _name, props) => [
                `${value}% (${formatINR(props.payload.revenue)} • ${props.payload.unitsSold} sold)`,
                'Share',
              ]}
              contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 13 }}
            />
            <Bar dataKey="share" radius={[0, 6, 6, 0]} barSize={20}>
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
