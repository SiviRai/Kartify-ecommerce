import React from 'react';
import { Link } from 'react-router-dom';
import { Eye } from 'lucide-react';
import { formatINR } from '../../data/mockData';
import StatusBadge from './StatusBadge';

export default function RecentOrders({ orders = [], onViewOrder }) {
  return (
    <div className="adm-card">
      <div className="adm-card-header">
        <div>
          <h2 className="adm-card-title">Recent Orders</h2>
          <p className="adm-card-subtitle">Latest store checkouts and fulfillment statuses</p>
        </div>
        <Link to="/admin/orders" className="adm-btn adm-btn-sm" style={{ textDecoration: 'none' }}>
          All Orders
        </Link>
      </div>

      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Product</th>
              <th>Amount</th>
              <th>Payment Status</th>
              <th>Order Status</th>
              <th>Date</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {orders.slice(0, 6).map((ord) => (
              <tr key={ord.id}>
                <td className="adm-num" style={{ color: 'var(--adm-accent)' }}>
                  {ord.id}
                </td>
                <td style={{ fontWeight: 600 }}>{ord.customer}</td>
                <td>{ord.product}</td>
                <td className="adm-num">{formatINR(ord.amount)}</td>
                <td>
                  <StatusBadge status={ord.paymentStatus} />
                </td>
                <td>
                  <StatusBadge status={ord.orderStatus} />
                </td>
                <td style={{ color: 'var(--adm-text-muted)', whiteSpace: 'nowrap' }}>
                  {ord.displayDate}
                </td>
                <td>
                  <button
                    type="button"
                    className="adm-btn adm-btn-sm"
                    onClick={() => onViewOrder && onViewOrder(ord)}
                  >
                    <Eye size={14} /> View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
