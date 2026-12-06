import React, { useMemo, useState } from 'react';
import { Eye, RotateCcw, Search, XCircle } from 'lucide-react';
import { adminApi } from '../../api/client';
import { useAdmin } from '../../context/AdminContext';
import { formatINR } from '../../data/mockData';
import StatusBadge from '../../components/admin/StatusBadge';
import Modal from '../../components/admin/Modal';

const ADMIN_ORDER_STATUSES = [
  'ORDER_CONFIRMED',
  'PRODUCT_PACKED',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'RETURNED',
];

export default function Orders() {
  const { orders, globalSearch, notify, refreshAdminData } = useAdmin();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [deliveryOtpModal, setDeliveryOtpModal] = useState(null); // { order, otp, note, error, busy }

  const effectiveQuery = (search || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      const qMatch =
        !effectiveQuery ||
        o.id.toLowerCase().includes(effectiveQuery) ||
        o.customer.toLowerCase().includes(effectiveQuery) ||
        o.product.toLowerCase().includes(effectiveQuery);
      const sMatch = statusFilter === 'ALL' || o.orderStatus === statusFilter;
      const dMatch = !dateFilter || o.date === dateFilter;
      return qMatch && sMatch && dMatch;
    });
  }, [orders, effectiveQuery, statusFilter, dateFilter]);

  const updateOrderStatus = async (orderOrId, nextStatus) => {
    const orderId = typeof orderOrId === 'string' ? orderOrId : orderOrId.id;
    const orderObj = typeof orderOrId === 'string' ? orders.find((o) => o.id === orderOrId) : orderOrId;

    if (nextStatus === 'DELIVERED') {
      setDeliveryOtpModal({
        order: orderObj || { id: orderId, customer: 'Customer' },
        otp: '',
        note: '',
        error: '',
        busy: false,
      });
      return;
    }

    try {
      await adminApi.updateOrderStatus(orderId, { status: nextStatus });
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) => (prev ? { ...prev, orderStatus: nextStatus } : null));
      }
      await refreshAdminData();
      if (nextStatus === 'OUT_FOR_DELIVERY') {
        notify(`Order ${orderId} is Out for Delivery — 6-digit Delivery OTP sent to customer!`);
      } else {
        notify(`Order ${orderId} updated to ${nextStatus.replace(/_/g, ' ')}`);
      }
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleVerifyDeliveryOtp = async (e) => {
    e.preventDefault();
    if (!deliveryOtpModal) return;
    if (!deliveryOtpModal.otp.trim()) {
      setDeliveryOtpModal((m) => ({ ...m, error: 'Please enter the 6-digit Delivery OTP from customer.' }));
      return;
    }
    setDeliveryOtpModal((m) => ({ ...m, busy: true, error: '' }));
    try {
      await adminApi.verifyDeliveryOtp(
        deliveryOtpModal.order.id,
        deliveryOtpModal.otp.trim(),
        deliveryOtpModal.note
      );
      if (selectedOrder?.id === deliveryOtpModal.order.id) {
        setSelectedOrder((prev) => (prev ? { ...prev, orderStatus: 'DELIVERED' } : null));
      }
      await refreshAdminData();
      notify(`Order ${deliveryOtpModal.order.id} verified & marked DELIVERED!`);
      setDeliveryOtpModal(null);
    } catch (err) {
      setDeliveryOtpModal((m) => ({ ...m, busy: false, error: err.message }));
    }
  };

  const handleConfirmSpecialAction = async () => {
    if (!confirmAction) return;
    const { order, type } = confirmAction;
    try {
      const target = type === 'CANCEL' ? 'CANCELLED' : 'RETURNED';
      await adminApi.updateOrderStatus(order.id, { status: target });
      await refreshAdminData();
      notify(`Order ${order.id} marked ${target}`);
    } catch (err) {
      notify(err.message, 'error');
    }
    setConfirmAction(null);
    setSelectedOrder(null);
  };

  return (
    <>
      <div className="adm-page-header">
        <div>
          <h1 className="adm-page-title">Orders Management</h1>
          <p className="adm-page-subtitle">
            Monitor customer orders, update fulfillment stages, and handle cancellations or returns.
          </p>
        </div>
      </div>

      <div className="adm-card">
        <div className="adm-toolbar">
          <div className="adm-toolbar-group" style={{ flex: 1 }}>
            <div style={{ position: 'relative', minWidth: 220, flex: '1 1 240px', maxWidth: 340 }}>
              <Search size={15} className="adm-search-icon" />
              <input
                type="search"
                className="adm-search-input"
                placeholder="Search order ID, customer, product..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="adm-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Order Statuses</option>
              {ADMIN_ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st.replace(/_/g, ' ')}
                </option>
              ))}
            </select>

            <input
              type="date"
              className="adm-input"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter by order date"
            />
            {dateFilter && (
              <button type="button" className="adm-btn adm-btn-sm" onClick={() => setDateFilter('')}>
                Clear Date
              </button>
            )}
          </div>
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
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 32, color: 'var(--adm-text-muted)' }}>
                    No orders match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((ord) => (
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
                      <select
                        className="adm-select"
                        style={{ height: 30, fontSize: '0.78rem', padding: '0 8px' }}
                        value={ord.orderStatus}
                        onChange={(e) => updateOrderStatus(ord.id, e.target.value)}
                        aria-label={`Update status for ${ord.id}`}
                      >
                        {ADMIN_ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td style={{ color: 'var(--adm-text-muted)', whiteSpace: 'nowrap' }}>
                      {ord.displayDate}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="adm-btn adm-btn-sm"
                          onClick={() => setSelectedOrder(ord)}
                        >
                          <Eye size={14} /> View
                        </button>
                        {ord.orderStatus !== 'CANCELLED' && ord.orderStatus !== 'DELIVERED' && (
                          <button
                            type="button"
                            className="adm-btn adm-btn-sm adm-btn-danger"
                            title="Cancel Order"
                            onClick={() => setConfirmAction({ order: ord, type: 'CANCEL' })}
                          >
                            <XCircle size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Details Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Order ${selectedOrder.id}` : 'Order Details'}
        size="lg"
        footer={
          selectedOrder && (
            <>
              {selectedOrder.orderStatus !== 'CANCELLED' && (
                <button
                  type="button"
                  className="adm-btn adm-btn-danger"
                  onClick={() => setConfirmAction({ order: selectedOrder, type: 'CANCEL' })}
                >
                  <XCircle size={15} /> Cancel Order
                </button>
              )}
              {selectedOrder.orderStatus !== 'RETURNED' && (
                <button
                  type="button"
                  className="adm-btn"
                  onClick={() => setConfirmAction({ order: selectedOrder, type: 'REFUND' })}
                >
                  <RotateCcw size={15} /> Return / Refund
                </button>
              )}
              <button type="button" className="adm-btn adm-btn-primary" onClick={() => setSelectedOrder(null)}>
                Done
              </button>
            </>
          )
        }
      >
        {selectedOrder && (
          <div style={{ display: 'grid', gap: 14, fontSize: '0.88rem' }}>
            <div className="adm-form-grid">
              <div style={{ padding: 12, borderRadius: 10, background: 'var(--adm-bg)', border: '1px solid var(--adm-border-soft)' }}>
                <div style={{ fontSize: '0.73rem', color: 'var(--adm-text-muted)', fontWeight: 700 }}>
                  CUSTOMER
                </div>
                <div style={{ fontWeight: 700, marginTop: 4 }}>{selectedOrder.customer}</div>
                <div style={{ color: 'var(--adm-text-muted)', fontSize: '0.8rem' }}>
                  {selectedOrder.customerEmail}
                </div>
              </div>

              <div style={{ padding: 12, borderRadius: 10, background: 'var(--adm-bg)', border: '1px solid var(--adm-border-soft)' }}>
                <div style={{ fontSize: '0.73rem', color: 'var(--adm-text-muted)', fontWeight: 700 }}>
                  STATUSES &amp; DATE
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
                  <StatusBadge status={selectedOrder.paymentStatus} />
                  <StatusBadge status={selectedOrder.orderStatus} />
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--adm-text-muted)', marginTop: 6 }}>
                  Order Date: {selectedOrder.displayDate}
                </div>
              </div>
            </div>

            <div style={{ padding: 12, borderRadius: 10, background: 'var(--adm-bg)', border: '1px solid var(--adm-border-soft)' }}>
              <div style={{ fontSize: '0.73rem', color: 'var(--adm-text-muted)', fontWeight: 700 }}>
                SHIPPING ADDRESS
              </div>
              <div style={{ marginTop: 4 }}>{selectedOrder.shippingAddress}</div>
            </div>

            <div className="adm-field">
              <label>Update Fulfillment Status</label>
              <select
                className="adm-select"
                value={selectedOrder.orderStatus}
                onChange={(e) => updateOrderStatus(selectedOrder.id, e.target.value)}
              >
                {ADMIN_ORDER_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>

            <table className="adm-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Quantity</th>
                  <th>Unit Price</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {selectedOrder.items.map((it, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: 600 }}>{it.name}</td>
                    <td className="adm-num">{it.qty}</td>
                    <td className="adm-num">{formatINR(it.price)}</td>
                    <td className="adm-num">{formatINR(it.price * it.qty)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1rem', borderTop: '1px solid var(--adm-border)', paddingTop: 10 }}>
              <span>Order Total</span>
              <span className="adm-num">{formatINR(selectedOrder.amount)}</span>
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel / Refund Confirmation */}
      <Modal
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        title={confirmAction?.type === 'CANCEL' ? 'Cancel Order' : 'Process Return & Refund'}
        footer={
          <>
            <button type="button" className="adm-btn" onClick={() => setConfirmAction(null)}>
              Back
            </button>
            <button
              type="button"
              className="adm-btn adm-btn-danger"
              onClick={handleConfirmSpecialAction}
            >
              Confirm
            </button>
          </>
        }
      >
        <p style={{ margin: 0, color: 'var(--adm-text-muted)', fontSize: '0.9rem' }}>
          {confirmAction?.type === 'CANCEL'
            ? `Cancel order ${confirmAction?.order.id} for ${confirmAction?.order.customer}?`
            : `Mark order ${confirmAction?.order.id} as Returned and issue a refund of ${formatINR(
                confirmAction?.order.amount
              )}?`}
        </p>
      </Modal>

      {/* Verify Customer Delivery OTP Modal */}
      <Modal
        open={Boolean(deliveryOtpModal)}
        onClose={() => !deliveryOtpModal?.busy && setDeliveryOtpModal(null)}
        title={`Verify Delivery OTP — ${deliveryOtpModal?.order?.id || ''}`}
      >
        {deliveryOtpModal && (
          <form onSubmit={handleVerifyDeliveryOtp} style={{ display: 'grid', gap: 14 }}>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--adm-text-muted)' }}>
              Enter the <strong>6-digit Delivery OTP</strong> shown in{' '}
              <strong>{deliveryOtpModal.order.customer}</strong>&apos;s Kartify account / notifications to confirm delivery.
            </p>
            {deliveryOtpModal.error && (
              <div style={{ padding: '10px 12px', borderRadius: 8, background: '#fef2f2', color: '#dc2626', fontSize: '0.84rem', fontWeight: 600 }}>
                {deliveryOtpModal.error}
              </div>
            )}
            <div className="adm-field">
              <label>Customer 6-Digit Delivery OTP *</label>
              <input
                className="adm-input adm-num"
                maxLength={6}
                placeholder="e.g. 482910"
                style={{ letterSpacing: '0.2em', fontWeight: 800, fontSize: '1.05rem' }}
                value={deliveryOtpModal.otp}
                onChange={(e) =>
                  setDeliveryOtpModal((m) => ({ ...m, otp: e.target.value.replace(/\D/g, '').slice(0, 6) }))
                }
                required
              />
            </div>
            <div className="adm-field">
              <label>Delivery Handover Note (optional)</label>
              <input
                className="adm-input"
                placeholder="e.g. Handed over at doorstep"
                value={deliveryOtpModal.note}
                onChange={(e) => setDeliveryOtpModal((m) => ({ ...m, note: e.target.value }))}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="adm-btn"
                disabled={deliveryOtpModal.busy}
                onClick={() => setDeliveryOtpModal(null)}
              >
                Cancel
              </button>
              <button type="submit" className="adm-btn adm-btn-primary" disabled={deliveryOtpModal.busy}>
                {deliveryOtpModal.busy ? 'Verifying OTP...' : 'Verify OTP & Mark Delivered'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
