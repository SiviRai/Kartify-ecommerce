import React from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  IndianRupee,
  Package,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';

const ICON_MAP = {
  IndianRupee,
  ShoppingBag,
  Users,
  Package,
  TrendingUp,
  Clock,
};

export default function StatCard({ label, value, change, positive = true, subtext, icon = 'TrendingUp', tone = 'blue' }) {
  const Icon = ICON_MAP[icon] || TrendingUp;

  return (
    <div className="adm-kpi-card">
      <div className="adm-kpi-top">
        <span className="adm-kpi-label">{label}</span>
        <span className={`adm-kpi-icon adm-tone-${tone}`}>
          <Icon size={17} />
        </span>
      </div>
      <div className="adm-kpi-val">{value}</div>
      <div className="adm-kpi-foot">
        {change && (
          <span className={positive ? 'adm-growth-up' : 'adm-growth-down'}>
            {positive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {change}
          </span>
        )}
        {subtext && <span style={{ color: 'var(--adm-text-muted)' }}>{subtext}</span>}
      </div>
    </div>
  );
}
