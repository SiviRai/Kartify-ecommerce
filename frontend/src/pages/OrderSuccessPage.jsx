import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CalendarClock, CheckCircle2, Coins, FileText, MapPin, Package, Printer, ShieldCheck, Truck } from 'lucide-react';
import { orderApi } from '../api/client';

export default function OrderSuccessPage() {
  const { id } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);

  useEffect(() => {
    if (!order && id) {
      orderApi
        .details(id)
        .then(setOrder)
        .finally(() => setLoading(false));
    }
  }, [id, order]);

  if (loading) {
    return (
      <div className="container page-section">
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          Loading invoice details...
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container page-section">
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          Order not found.
        </div>
      </div>
    );
  }

  const eta = new Date(new Date(order.createdAt).getTime() + 3 * 86400000);
  const etaText = eta.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  const isCod = order.paymentMethod === 'CASH_ON_DELIVERY';
  const invoiceNo = `INV-${order.orderNumber}`;
  const invoiceDate = new Date(order.createdAt).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  // Compute clean inclusive 18% GST breakup (9% CGST + 9% SGST) on subtotal
  const subtotalNum = Number(order.subtotal || 0);
  const baseTaxableTotal = Number((subtotalNum / 1.18).toFixed(2));
  const totalGst = Number((subtotalNum - baseTaxableTotal).toFixed(2));
  const cgstTotal = Number((totalGst / 2).toFixed(2));
  const sgstTotal = Number((totalGst - cgstTotal).toFixed(2));

  return (
    <div className="container page-section" style={{ maxWidth: 860 }}>
      <div className="card" style={{ borderTop: '4px solid var(--green)' }}>
        {/* Confirmation & Official Tax Invoice Header */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <CheckCircle2 size={36} color="var(--green)" />
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--brand)' }}>
                TAX INVOICE / BILL OF SUPPLY
              </div>
              <h1 style={{ fontSize: '1.3rem', fontWeight: 800 }}>Order Confirmed — #{order.orderNumber}</h1>
              <p style={{ color: 'var(--muted)', fontSize: '0.84rem' }} className="tabular">
                Invoice No: <strong style={{ color: 'var(--ink)' }}>{invoiceNo}</strong> • Date: {invoiceDate}
              </p>
            </div>
          </div>

          <button type="button" className="btn btn-primary btn-sm no-print" onClick={() => window.print()}>
            <Printer size={15} /> Download / Print GST Invoice PDF
          </button>
        </div>

        {/* Seller GSTIN & Customer Shipping Parties */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 14,
            margin: '16px 0',
            padding: 14,
            background: 'var(--surface-subtle)',
            borderRadius: 10,
            border: '1px solid var(--border)',
            fontSize: '0.83rem',
          }}
        >
          <div>
            <div style={{ fontWeight: 800, fontSize: '0.74rem', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 4 }}>
              Sold By (Registered Supplier)
            </div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Kartify Retail Hub Pvt. Ltd.</div>
            <div style={{ color: 'var(--ink-secondary)', marginTop: 2 }}>
              Plot 44, Logistics Tech Park, New Delhi - 110001
            </div>
            <div style={{ marginTop: 4, fontWeight: 700 }} className="tabular">
              GSTIN: <span style={{ color: 'var(--brand)' }}>07AABCK1928F1Z5</span>
            </div>
          </div>

          <div>
            <div style={{ fontWeight: 800, fontSize: '0.74rem', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 4 }}>
              Billing &amp; Shipping Address
            </div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
              <MapPin size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} color="var(--brand)" />
              {order.deliveryName} ({order.deliveryPhone})
            </div>
            <div style={{ color: 'var(--ink-secondary)', marginTop: 2 }}>{order.deliveryAddressText}</div>
            <div style={{ marginTop: 4, color: 'var(--muted)' }}>
              Order Delivery Estimate: <strong style={{ color: 'var(--green)' }}>By {etaText}</strong>
            </div>
          </div>
        </div>

        {/* Payment Summary Strip */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 18,
            justifyContent: 'space-between',
            padding: '10px 14px',
            border: '1px solid var(--border)',
            borderRadius: 8,
            marginBottom: 16,
            fontSize: '0.84rem',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <CalendarClock size={16} color="var(--green)" />
            Payment Mode: <strong>{order.paymentMethod?.replaceAll('_', ' ')}</strong>
          </span>
          <span>
            Status:{' '}
            <strong style={{ color: isCod ? '#b45309' : 'var(--green)' }}>
              {isCod ? 'Pay on Delivery (COD)' : 'Paid Online (Verified)'}
            </strong>
          </span>
          {order.paymentId && (
            <span className="tabular">
              Ref ID: <strong>{order.paymentId}</strong>
            </span>
          )}
        </div>

        {/* Itemized GST Tax Breakdown Table */}
        <div style={{ overflowX: 'auto' }}>
          <h2 style={{ fontSize: '0.96rem', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
            <FileText size={16} color="var(--brand)" /> Itemized GST Invoice Breakdown
          </h2>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
            <thead>
              <tr style={{ background: 'var(--surface-subtle)', borderBottom: '1px solid var(--border-strong)', textAlign: 'left' }}>
                <th style={{ padding: '8px 10px' }}>Item Description</th>
                <th style={{ padding: '8px 10px' }}>Qty</th>
                <th style={{ padding: '8px 10px' }}>Taxable Val</th>
                <th style={{ padding: '8px 10px' }}>CGST (9%)</th>
                <th style={{ padding: '8px 10px' }}>SGST (9%)</th>
                <th style={{ padding: '8px 10px', textAlign: 'right' }}>Total (Incl. Tax)</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {order.items?.map((item) => {
                const lineInc = Number(item.lineTotal || 0);
                const taxable = Number((lineInc / 1.18).toFixed(2));
                const gst = Number((lineInc - taxable).toFixed(2));
                const halfGst = Number((gst / 2).toFixed(2));
                const otherHalf = Number((gst - halfGst).toFixed(2));
                return (
                  <tr key={item.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '10px', fontWeight: 600 }}>{item.productName}</td>
                    <td style={{ padding: '10px' }}>{item.quantity}</td>
                    <td style={{ padding: '10px' }}>₹{taxable.toLocaleString('en-IN')}</td>
                    <td style={{ padding: '10px' }}>₹{halfGst.toLocaleString('en-IN')}</td>
                    <td style={{ padding: '10px' }}>₹{otherHalf.toLocaleString('en-IN')}</td>
                    <td style={{ padding: '10px', textAlign: 'right', fontWeight: 700 }}>
                      ₹{lineInc.toLocaleString('en-IN')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Totals, Coupon, SuperCoins & Authorized Footer */}
        <div
          style={{
            marginTop: 16,
            paddingTop: 14,
            borderTop: '1px dashed var(--border-strong)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: 16,
            alignItems: 'end',
          }}
        >
          <div style={{ fontSize: '0.8rem', color: 'var(--muted)', display: 'grid', gap: 5 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--ink)', fontWeight: 700 }}>
              <ShieldCheck size={15} color="var(--green)" /> Computer Generated GST Tax Invoice
            </div>
            <div>Tax Summary: Taxable ₹{baseTaxableTotal.toLocaleString('en-IN')} + CGST ₹{cgstTotal} + SGST ₹{sgstTotal}</div>
            {Number(order.coinsEarned || 0) > 0 && (
              <div style={{ color: '#d97706', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Coins size={14} /> +{order.coinsEarned} Kartify SuperCoins credited on delivery!
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gap: 6, fontSize: '0.89rem' }} className="tabular">
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Items Total (Incl. GST)</span>
              <span>₹{subtotalNum.toLocaleString('en-IN')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Shipping</span>
              <span style={{ color: Number(order.deliveryFee) === 0 ? 'var(--green)' : 'inherit', fontWeight: 600 }}>
                {Number(order.deliveryFee) === 0 ? 'FREE' : `₹${order.deliveryFee}`}
              </span>
            </div>
            {Number(order.couponDiscount || 0) > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--green)', fontWeight: 600 }}>
                <span>Promo Coupon ({order.couponCode})</span>
                <span>− ₹{Number(order.couponDiscount).toLocaleString('en-IN')}</span>
              </div>
            )}
            {Number(order.coinsUsed || 0) > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#d97706', fontWeight: 600 }}>
                <span>SuperCoins Redeemed</span>
                <span>− ₹{Number(order.coinsUsed).toLocaleString('en-IN')}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1.12rem', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
              <span>{isCod ? 'Grand Total Payable' : 'Grand Total Paid'}</span>
              <span>₹{Number(order.totalAmount).toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 22 }}>
          <Link to={`/orders/${order.id}`} className="btn btn-primary">
            <Truck size={16} /> Track Order
          </Link>
          <Link to="/" className="btn btn-outline">
            <Package size={16} /> Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
