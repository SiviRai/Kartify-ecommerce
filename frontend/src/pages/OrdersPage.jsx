import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  FileText,
  KeyRound,
  MapPin,
  Package,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Truck,
  XCircle,
} from 'lucide-react';
import { orderApi } from '../api/client';
import { useApp } from '../context/AppContext';

const ORDER_STAGES = [
  { key: 'ORDER_CONFIRMED', label: 'Order Confirmed' },
  { key: 'PRODUCT_PACKED', label: 'Product Packed' },
  { key: 'SHIPPED', label: 'Shipped' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { key: 'DELIVERED', label: 'Delivered' },
];

const STATUS_FILTERS = [
  { key: 'SUCCESS', labelKey: 'filterAllOrders', fallback: 'Successful Orders' },
  { key: 'ORDER_CONFIRMED', labelKey: 'filterConfirmed', fallback: 'Confirmed' },
  { key: 'PRODUCT_PACKED', labelKey: 'filterPacked', fallback: 'Packed' },
  { key: 'SHIPPED', label: 'Shipped' },
  { key: 'OUT_FOR_DELIVERY', labelKey: 'filterOutForDelivery', fallback: 'Out for Delivery' },
  { key: 'DELIVERED', labelKey: 'filterDelivered', fallback: 'Delivered' },
  { key: 'CANCELLED', labelKey: 'filterCancelled', fallback: 'Cancelled' },
  { key: 'RETURNED', labelKey: 'filterReturned', fallback: 'Returned' },
  { key: 'ALL', labelKey: 'filterAllOrders', fallback: 'All' },
];

const formatINR2 = (value) =>
  '₹' +
  Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function OrdersPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token, showToast, lastRealtimeEventAt, t } = useApp();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('SUCCESS');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionModal, setActionModal] = useState(null);
  const [actionReason, setActionReason] = useState('');
  const [cancelOtp, setCancelOtp] = useState('');
  const [otpSentInfo, setOtpSentInfo] = useState(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadOrders = useCallback(async (silent = false) => {
    if (!token) {
      navigate('/login');
      return;
    }
    if (!silent) {
      setLoading(true);
    }
    try {
      const list = await orderApi.list({ status: statusFilter, q: searchQuery.trim() });
      setOrders(Array.isArray(list) ? list : []);
    } catch (err) {
      if (err.status === 401) {
        navigate('/login');
        return;
      }
      showToast(err.message, 'error');
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [token, statusFilter, searchQuery, navigate, showToast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    if (lastRealtimeEventAt > 0 && token) {
      loadOrders(true);
    }
  }, [lastRealtimeEventAt, token, loadOrders]);

  const openActionModal = (type, order) => {
    setActionModal({ type, order });
    setActionReason('');
    setCancelOtp('');
    setOtpSentInfo(null);
    setModalError('');
  };

  const handleRequestCancelOtp = async () => {
    if (!actionModal?.order) return;
    setSendingOtp(true);
    setModalError('');
    try {
      const res = await orderApi.requestCancelOtp(actionModal.order.id);
      setOtpSentInfo(res);
      showToast('6-digit Cancel OTP sent to your Notification Bell!');
    } catch (err) {
      setModalError(err.message);
    } finally {
      setSendingOtp(false);
    }
  };

  const handleConfirmAction = async (e) => {
    e.preventDefault();
    if (!actionModal) return;
    setModalError('');
    if (actionModal.type === 'CANCEL' && !cancelOtp.trim()) {
      setModalError('Please send and enter the 6-digit Cancel OTP.');
      return;
    }
    setSubmitting(true);
    try {
      const { type, order } = actionModal;
      const updated =
        type === 'CANCEL'
          ? await orderApi.cancel(order.id, actionReason, cancelOtp.trim())
          : await orderApi.returnOrder(order.id, actionReason);
      await loadOrders();
      showToast(
        type === 'CANCEL'
          ? `Order #${updated.orderNumber} cancelled (OTP verified)`
          : `Return initiated for Order #${updated.orderNumber}`,
        'info'
      );
      setActionModal(null);
    } catch (err) {
      setModalError(err.message);
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) {
    return null;
  }

  return (
    <div className="container page-section">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <h1 style={{ fontSize: '1.35rem' }}>{t('myOrdersTitle')}</h1>
        <button type="button" className="btn btn-outline btn-sm" onClick={loadOrders}>
          <RefreshCw size={14} /> {t('refreshStatus')}
        </button>
      </div>

      {/* Search & Status Filter Bar */}
      <div className="card" style={{ marginBottom: 16, padding: '12px 14px', display: 'grid', gap: 10 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 360 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
            <input
              type="search"
              className="text-input"
              style={{ paddingLeft: 34 }}
              placeholder="Search by Order ID or product name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <span style={{ fontSize: '0.82rem', color: 'var(--muted)', fontWeight: 600 }}>
            {orders.length} {orders.length === 1 ? 'order' : 'orders'}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`btn btn-sm ${statusFilter === f.key ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setStatusFilter(f.key)}
            >
              {f.labelKey ? t(f.labelKey) : f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>{t('loadingProducts')}</div>
      ) : orders.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <Package size={40} color="var(--muted)" style={{ marginBottom: 10 }} />
          <h3>{t('noOrdersPlaced')}</h3>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
            {(statusFilter !== 'SUCCESS' || searchQuery) && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setStatusFilter('SUCCESS');
                  setSearchQuery('');
                }}
              >
                {t('filterAllOrders')}
              </button>
            )}
            <Link to="/" className="btn btn-primary">
              {t('continueShopping')}
            </Link>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 16 }}>
          {orders.map((order) => {
            const currentIndex = ORDER_STAGES.findIndex((s) => s.key === order.orderStatus);
            const isHighlighted = id && String(order.id) === String(id);
            const isCancelled = order.orderStatus === 'CANCELLED' || order.status === 'FAILED';
            const isReturned = order.orderStatus === 'RETURNED';
            const isPaid = order.paymentStatus === 'PAID' || order.paymentStatus === 'SUCCESS';
            const canCancel =
              !isCancelled &&
              !isReturned &&
              (order.orderStatus === 'ORDER_CONFIRMED' || order.orderStatus === 'PRODUCT_PACKED');
            const canReturn = order.orderStatus === 'DELIVERED';

            return (
              <div
                key={order.id}
                className="card"
                style={isHighlighted ? { border: '2px solid var(--brand)' } : undefined}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, borderBottom: '1px solid var(--border)', paddingBottom: 12 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 800, fontSize: '1.02rem' }} className="tabular">
                        Order #{order.orderNumber}
                      </span>
                      {isHighlighted && (
                        <span className="badge badge-green">New Order</span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--muted)', marginTop: 4 }}>
                      Placed on {new Date(order.createdAt).toLocaleString()} • Payment:{' '}
                      <strong>{order.paymentMethod?.replaceAll('_', ' ')}</strong> ({isPaid ? 'Paid' : 'Pay on Delivery'})
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 800, fontSize: '1.1rem' }} className="tabular">
                      {formatINR2(order.totalAmount)}
                    </div>
                    {(Number(order.couponDiscount || 0) > 0 || Number(order.coinsUsed || 0) > 0 || Number(order.coinsEarned || 0) > 0) && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: 2 }}>
                        {Number(order.couponDiscount || 0) > 0 && (
                          <span style={{ color: 'var(--green)', fontWeight: 700, marginRight: 6 }}>
                            {order.couponCode}: −₹{Number(order.couponDiscount).toLocaleString('en-IN')}
                          </span>
                        )}
                        {Number(order.coinsUsed || 0) > 0 && (
                          <span style={{ color: '#d97706', fontWeight: 700, marginRight: 6 }}>
                            Coins: −₹{order.coinsUsed}
                          </span>
                        )}
                        {Number(order.coinsEarned || 0) > 0 && (
                          <span style={{ color: '#d97706', fontWeight: 700 }}>
                            +{order.coinsEarned} Coins earned
                          </span>
                        )}
                      </div>
                    )}
                    {isCancelled ? (
                      <span className="badge badge-red">CANCELLED</span>
                    ) : isReturned ? (
                      <span className="badge badge-orange">RETURNED</span>
                    ) : (
                      <span className={`badge ${order.orderStatus === 'DELIVERED' ? 'badge-green' : 'badge-blue'}`}>
                        {ORDER_STAGES[currentIndex]?.label || order.orderStatus}
                      </span>
                    )}
                  </div>
                </div>

                {/* Items Table */}
                <div style={{ overflowX: 'auto', margin: '14px 0' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                    <thead>
                      <tr style={{ background: 'var(--surface-subtle)', borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                        <th style={{ padding: '8px 10px' }}>Image</th>
                        <th style={{ padding: '8px 10px' }}>Product</th>
                        <th style={{ padding: '8px 10px' }}>Description</th>
                        <th style={{ padding: '8px 10px' }}>Qty</th>
                        <th style={{ padding: '8px 10px' }}>Unit Price</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right' }}>Line Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {order.items?.map((item) => (
                        <tr key={item.id} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '10px' }}>
                            <img
                              src={item.productImage}
                              alt={item.productName}
                              style={{ width: 52, height: 52, borderRadius: 6, objectFit: 'cover', border: '1px solid var(--border)', display: 'block' }}
                            />
                          </td>
                          <td style={{ padding: '10px', fontWeight: 600 }}>
                            {item.productName}
                          </td>
                          <td style={{ padding: '10px', color: 'var(--muted)', maxWidth: 260, fontSize: '0.82rem' }}>
                            {item.description || '—'}
                          </td>
                          <td style={{ padding: '10px' }} className="tabular">
                            {item.quantity}
                          </td>
                          <td style={{ padding: '10px', whiteSpace: 'nowrap' }} className="tabular">
                            {formatINR2(item.unitPrice)}
                          </td>
                          <td style={{ padding: '10px', textAlign: 'right', fontWeight: 700, whiteSpace: 'nowrap' }} className="tabular">
                            {formatINR2(item.lineTotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Cancelled / Returned Status Note OR 5-Stage Tracking Stepper */}
                {isCancelled || isReturned ? (
                  <div
                    style={{
                      background: isCancelled ? '#fef2f2' : '#fffbeb',
                      borderRadius: 8,
                      padding: '12px 14px',
                      border: `1px solid ${isCancelled ? '#fecaca' : '#fde68a'}`,
                      fontSize: '0.85rem',
                    }}
                  >
                    <strong>{isCancelled ? 'Order Cancelled' : 'Order Returned'}</strong>
                    {order.returnReason && (
                      <div style={{ color: 'var(--ink-secondary)', marginTop: 3 }}>
                        Reason: {order.returnReason}
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ background: 'var(--surface-subtle)', borderRadius: 8, padding: '14px 16px', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                      <strong style={{ fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Truck size={16} color="var(--brand)" /> Live Order Tracking
                      </strong>
                      <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                        Partner: {order.deliveryPartnerName}
                      </span>
                    </div>

                    <div className="tracking-stepper">
                      {ORDER_STAGES.map((stage, idx) => {
                        const done = idx <= currentIndex;
                        const current = idx === currentIndex;
                        const event = order.trackingEvents?.find((e) => e.status === stage.key);
                        return (
                          <div
                            key={stage.key}
                            className={`track-step ${done ? 'done' : ''} ${current ? 'current' : ''}`}
                          >
                            <div className="track-dot">{done ? <Check size={15} /> : idx + 1}</div>
                            <div>
                              <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>{stage.label}</div>
                              {event && (
                                <div style={{ fontSize: '0.72rem', color: 'var(--muted)', marginTop: 2 }}>
                                  {new Date(event.eventTime).toLocaleDateString()}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {order.orderStatus === 'OUT_FOR_DELIVERY' && order.deliveryOtp && (
                      <div
                        style={{
                          marginTop: 12,
                          padding: '10px 14px',
                          borderRadius: 8,
                          background: '#fffbeb',
                          border: '1px solid #fcd34d',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: 10,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', color: '#78350f' }}>
                          <KeyRound size={16} color="#d97706" />
                          <span>
                            <strong>Delivery OTP:</strong> Share this 6-digit code with your delivery partner at doorstep:
                          </span>
                        </div>
                        <span
                          className="tabular"
                          style={{
                            fontWeight: 800,
                            fontSize: '1.05rem',
                            letterSpacing: '0.16em',
                            padding: '4px 12px',
                            borderRadius: 6,
                            background: '#fef3c7',
                            color: '#92400e',
                            border: '1px solid #f59e0b',
                          }}
                        >
                          {order.deliveryOtp}
                        </span>
                      </div>
                    )}

                    {order.orderStatus === 'DELIVERED' && order.deliveryOtpVerified && (
                      <div
                        style={{
                          marginTop: 10,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          color: 'var(--green)',
                        }}
                      >
                        <ShieldCheck size={14} /> Delivered &amp; verified via 6-digit Delivery OTP
                      </div>
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.85rem', color: 'var(--ink-secondary)' }}>
                    <MapPin size={16} color="var(--brand)" style={{ marginTop: 2, flexShrink: 0 }} />
                    <span>
                      <strong>Deliver to:</strong> {order.deliveryName} ({order.deliveryPhone}) —{' '}
                      {order.deliveryAddressText}
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <Link
                      to={`/order-success/${order.id}`}
                      state={{ order }}
                      className="btn btn-outline btn-sm"
                    >
                      <FileText size={14} /> Invoice Receipt
                    </Link>
                    {canCancel && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => openActionModal('CANCEL', order)}
                      >
                        <XCircle size={14} /> Cancel Order
                      </button>
                    )}
                    {canReturn && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => openActionModal('RETURN', order)}
                      >
                        <RotateCcw size={14} /> Return Order
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Cancel / Return Reason Modal */}
      {actionModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 80,
          }}
          onClick={() => !submitting && setActionModal(null)}
        >
          <form
            className="card"
            style={{ width: '100%', maxWidth: 440, display: 'grid', gap: 12 }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleConfirmAction}
          >
            <h2 style={{ fontSize: '1.08rem', margin: 0 }}>
              {actionModal.type === 'CANCEL'
                ? `Cancel Order #${actionModal.order.orderNumber}`
                : `Return Order #${actionModal.order.orderNumber}`}
            </h2>
            <p style={{ fontSize: '0.86rem', color: 'var(--muted)', margin: 0 }}>
              {actionModal.type === 'CANCEL'
                ? 'For security, verify cancellation using a 6-digit Cancel OTP sent to your Notification Bell. Cancelling restores item stock.'
                : 'Returning a delivered order restores stock and initiates refund.'}
            </p>
            {modalError && (
              <div style={{ background: '#fef2f2', color: 'var(--danger)', border: '1px solid #fecaca', padding: '8px 10px', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600 }}>
                {modalError}
              </div>
            )}
            {actionModal.type === 'CANCEL' && (
              <div style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border)', borderRadius: 8, padding: 10, display: 'grid', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink-secondary)' }}>
                    {otpSentInfo
                      ? `OTP sent (${otpSentInfo.maskedDestination}) — check Bell icon`
                      : 'Step 1: Request your 6-digit Cancel OTP'}
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={sendingOtp}
                    onClick={handleRequestCancelOtp}
                  >
                    {sendingOtp ? 'Sending...' : otpSentInfo ? 'Resend OTP' : 'Send Cancel OTP'}
                  </button>
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                    Enter 6-Digit Cancel OTP *
                  </label>
                  <input
                    className="text-input tabular"
                    maxLength={6}
                    placeholder="e.g. 482910"
                    style={{ letterSpacing: '0.18em', fontWeight: 700 }}
                    value={cancelOtp}
                    onChange={(e) => setCancelOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    required
                  />
                </div>
              </div>
            )}
            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                Reason (optional)
              </label>
              <input
                className="text-input"
                placeholder={
                  actionModal.type === 'CANCEL'
                    ? 'e.g. Ordered by mistake / want to change address'
                    : 'e.g. Size issue / damaged packaging'
                }
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={submitting}
                onClick={() => setActionModal(null)}
              >
                Close
              </button>
              <button
                type="submit"
                className={`btn btn-sm ${actionModal.type === 'CANCEL' ? 'btn-danger' : 'btn-primary'}`}
                disabled={submitting}
              >
                {submitting
                  ? 'Verifying...'
                  : actionModal.type === 'CANCEL'
                  ? 'Verify OTP & Cancel Order'
                  : 'Confirm Return'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
