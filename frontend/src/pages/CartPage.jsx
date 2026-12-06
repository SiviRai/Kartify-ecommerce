import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function CartPage() {
  const { token, cart, refreshCart, updateCartItem, removeCartItem, t } = useApp();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    refreshCart().finally(() => setLoading(false));
  }, [token, refreshCart]);

  if (!token) {
    return (
      <div className="container page-section">
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <ShoppingBag size={40} color="var(--brand)" style={{ marginBottom: 12 }} />
          <h2>{t('yourShoppingCart')}</h2>
          <p style={{ color: 'var(--muted)', margin: '8px 0 18px', fontSize: '0.92rem' }}>
            {t('signInCartDesc')}
          </p>
          <Link to="/login" className="btn btn-primary">
            {t('signIn')}
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container page-section">
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>{t('loadingCart')}</div>
      </div>
    );
  }

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="container page-section">
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <ShoppingBag size={40} color="var(--muted)" style={{ marginBottom: 12 }} />
          <h2>{t('cartEmptyTitle')}</h2>
          <p style={{ color: 'var(--muted)', margin: '8px 0 18px', fontSize: '0.92rem' }}>
            {t('cartEmptyDesc')}
          </p>
          <Link to="/" className="btn btn-primary">
            {t('continueShopping')}
          </Link>
        </div>
      </div>
    );
  }

  const freeShippingRemaining = Math.max(0, 1000 - Number(cart.subtotal || 0));

  return (
    <div className="container page-section">
      <h1 style={{ fontSize: '1.3rem', marginBottom: 14 }}>
        {t('shoppingCartTitle')} ({cart.totalQuantity} {cart.totalQuantity === 1 ? t('itemSingular') : t('itemPlural')})
      </h1>

      <div className="two-col-layout">
        <div style={{ display: 'grid', gap: 12 }}>
          <div
            className="card"
            style={{
              padding: '12px 16px',
              background: freeShippingRemaining === 0 ? 'var(--green-soft)' : '#fffbeb',
              borderColor: freeShippingRemaining === 0 ? '#bbf7d0' : '#fde68a',
              fontSize: '0.86rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <CheckCircle2 size={17} color={freeShippingRemaining === 0 ? 'var(--green)' : '#d97706'} />
            {freeShippingRemaining === 0
              ? t('freeShippingQualified')
              : `+ ₹${freeShippingRemaining.toLocaleString('en-IN')} → ${t('freeLabel')} Shipping`}
          </div>

          {cart.items.map((item) => (
            <div key={item.id} className="card" style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
              <Link to={`/product/${item.productId}`} style={{ width: 90, height: 90, flexShrink: 0 }}>
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)' }}
                />
              </Link>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '0.74rem', color: 'var(--muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                  {item.brand}
                </div>
                <Link to={`/product/${item.productId}`} style={{ fontWeight: 600, fontSize: '0.94rem' }}>
                  {item.name}
                </Link>
                <div className="price-row" style={{ marginTop: 4 }}>
                  <span className="price-now">
                    ₹{Number(item.unitPrice).toLocaleString('en-IN')}
                  </span>
                  {item.mrp > item.unitPrice && (
                    <span className="price-mrp">
                      ₹{Number(item.mrp).toLocaleString('en-IN')}
                    </span>
                  )}
                  <span style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', marginLeft: 'auto', fontWeight: 700 }} className="tabular">
                    {t('itemTotal')}: ₹{Number(item.itemTotal).toLocaleString('en-IN')}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', border: '1px solid var(--border-strong)', borderRadius: 6 }}>
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ background: 'transparent', border: 'none' }}
                      aria-label="Decrease quantity"
                      onClick={() => updateCartItem(item.productId, item.quantity - 1).catch(() => {})}
                    >
                      <Minus size={14} />
                    </button>
                    <span style={{ padding: '0 10px', fontWeight: 700 }} className="tabular">{item.quantity}</span>
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ background: 'transparent', border: 'none' }}
                      aria-label="Increase quantity"
                      onClick={() => updateCartItem(item.productId, item.quantity + 1).catch(() => {})}
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => removeCartItem(item.productId).catch(() => {})}
                  >
                    <Trash2 size={14} /> {t('remove')}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary */}
        <div className="card" style={{ position: 'sticky', top: 112 }}>
          <h2 style={{ fontSize: '0.96rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--muted)', borderBottom: '1px solid var(--border)', paddingBottom: 10, marginBottom: 14 }}>
            {t('orderSummary')}
          </h2>

          <div style={{ display: 'grid', gap: 10, fontSize: '0.92rem' }} className="tabular">
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{t('totalLabel')} ({cart.totalProducts} / {cart.totalQuantity})</span>
              <span>₹{Number(cart.subtotal).toLocaleString('en-IN')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--green)' }}>
              <span>{t('mrpSavings')}</span>
              <span>− ₹{Number(cart.discountAmount).toLocaleString('en-IN')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{t('shippingLabel')}</span>
              <span style={{ color: Number(cart.shipping) === 0 ? 'var(--green)' : 'inherit', fontWeight: 600 }}>
                {Number(cart.shipping) === 0 ? t('freeLabel') : `₹${cart.shipping}`}
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                borderTop: '1px dashed var(--border-strong)',
                paddingTop: 12,
                fontWeight: 800,
                fontSize: '1.08rem',
              }}
            >
              <span>{t('totalLabel')}</span>
              <span>₹{Number(cart.total).toLocaleString('en-IN')}</span>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-orange btn-block"
            style={{ marginTop: 18 }}
            onClick={() => navigate('/checkout')}
          >
            {t('proceedToCheckout')} <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
