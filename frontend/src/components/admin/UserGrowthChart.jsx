import React, { useMemo } from 'react';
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

export default function UserGrowthChart({ data }) {
  const { analytics } = useAdmin();

  const chartData = useMemo(() => {
    if (Array.isArray(data) && data.length > 0) return data;
    return (analytics?.userGrowth?.series || []).map((row) => ({
      month: row.label,
      newUsers: Number(row.users || 0),
      activeBuyers: Number(row.activeBuyers || 0),
    }));
  }, [data, analytics]);

  return (
    <div style={{ width: '100%', height: 220 }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="usrGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 13 }} />
          <Area
            type="monotone"
            dataKey="newUsers"
            name="Registered Users"
            stroke="#10b981"
            strokeWidth={2.5}
            fill="url(#usrGrad)"
            activeDot={{ r: 5 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
