import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, XCircle } from 'lucide-react';
import StatusBadge from './StatusBadge';

export default function LowStockAlert({ lowStock = [], outOfStock = [] }) {
  return (
    <div className="adm-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="adm-card-header" style={{ marginBottom: 0 }}>
        <div>
          <h2 className="adm-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={18} color="#d97706" />
            Stock Alerts
          </h2>
          <p className="adm-card-subtitle">Immediate inventory replenishment required</p>
        </div>
        <Link to="/admin/inventory" className="adm-btn adm-btn-sm" style={{ textDecoration: 'none' }}>
          Manage Stock
        </Link>
      </div>

      <div>
        <div
          style={{
            fontSize: '0.74rem',
            fontWeight: 800,
            color: '#b45309',
            letterSpacing: '0.05em',
            marginBottom: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <AlertTriangle size={14} /> LOW STOCK
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {lowStock.map((item) => (
            <div
              key={item.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '9px 12px',
                borderRadius: 9,
                background: '#fffbeb',
                border: '1px solid #fde68a',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#78350f' }}>
                  {item.name}
                </div>
                <div style={{ fontSize: '0.74rem', color: '#92400e' }}>{item.category}</div>
              </div>
              <StatusBadge status="LOW_STOCK" label={`${item.left} left`} />
            </div>
          ))}
        </div>
      </div>

      <div>
        <div
          style={{
            fontSize: '0.74rem',
            fontWeight: 800,
            color: '#b91c1c',
            letterSpacing: '0.05em',
            marginBottom: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <XCircle size={14} /> OUT OF STOCK
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {outOfStock.map((item) => (
            <div
              key={item.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '9px 12px',
                borderRadius: 9,
                background: '#fef2f2',
                border: '1px solid #fecaca',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#7f1d1d' }}>
                  {item.name}
                </div>
                <div style={{ fontSize: '0.74rem', color: '#991b1b' }}>{item.category}</div>
              </div>
              <StatusBadge status="OUT_OF_STOCK" label="OUT OF STOCK" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
