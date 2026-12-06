import React from 'react';

const BADGE_STYLE = {
  // Payment statuses
  SUCCESS: 'adm-badge-success',
  PAID: 'adm-badge-success',
  PENDING: 'adm-badge-warning',
  FAILED: 'adm-badge-danger',
  REFUNDED: 'adm-badge-purple',
  // Order statuses
  PLACED: 'adm-badge-neutral',
  CONFIRMED: 'adm-badge-info',
  PACKED: 'adm-badge-purple',
  SHIPPED: 'adm-badge-info',
  OUT_FOR_DELIVERY: 'adm-badge-warning',
  DELIVERED: 'adm-badge-success',
  CANCELLED: 'adm-badge-danger',
  RETURNED: 'adm-badge-neutral',
  // Stock & Entity statuses
  AVAILABLE: 'adm-badge-success',
  IN_STOCK: 'adm-badge-success',
  LOW_STOCK: 'adm-badge-warning',
  'LOW STOCK': 'adm-badge-warning',
  OUT_OF_STOCK: 'adm-badge-danger',
  'OUT OF STOCK': 'adm-badge-danger',
  ACTIVE: 'adm-badge-success',
  INACTIVE: 'adm-badge-neutral',
  BLOCKED: 'adm-badge-danger',
  ADMIN: 'adm-badge-purple',
  CUSTOMER: 'adm-badge-info',
};

export default function StatusBadge({ status, label }) {
  const normalized = String(status || '').toUpperCase();
  const cls = BADGE_STYLE[normalized] || 'adm-badge-neutral';
  const text = label || normalized.replace(/_/g, ' ');
  return <span className={`adm-badge ${cls}`}>{text}</span>;
}
