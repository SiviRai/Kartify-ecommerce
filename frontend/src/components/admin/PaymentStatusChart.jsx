import React, { useMemo } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useAdmin } from '../../context/AdminContext';

const COLORS = {
  'Paid / Success': '#059669',
  'Pending / COD': '#d97706',
  Failed: '#dc2626',
};

export default function PaymentStatusChart({ data }) {
  const { analytics } = useAdmin();

  const chartData = useMemo(() => {
    const raw = Array.isArray(data) ? data : (analytics?.paymentAnalytics?.series || []);
    return raw
      .map((item) => ({
        name: item.name,
        value: Number(item.value || 0),
        color: item.color || COLORS[item.name] || '#64748b',
      }))
      .filter((d) => d.value > 0);
  }, [data, analytics]);

  const displayData = chartData.length > 0
    ? chartData
    : [{ name: 'No Payments', value: 1, color: '#e2e8f0' }];

  return (
    <div style={{ width: '100%', height: 220 }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={displayData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={52}
            outerRadius={82}
            paddingAngle={2}
          >
            {displayData.map((entry) => (
              <Cell key={entry.name} fill={entry.color} stroke="none" />
            ))}
          </Pie>
          <Tooltip
            formatter={(val, name) => [chartData.length > 0 ? val.toLocaleString('en-IN') : 0, name]}
            contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 13 }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
