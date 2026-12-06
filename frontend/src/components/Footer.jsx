import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function Footer() {
  const { t } = useApp();

  return (
    <footer
      style={{
        background: '#111827',
        color: '#9ca3af',
        padding: '36px 0 40px',
        marginTop: 36,
        fontSize: '0.84rem',
        borderTop: '1px solid #1f2937',
      }}
    >
      <div
        className="container"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 24,
        }}
      >
        <div>
          <div style={{ color: '#fff', fontWeight: 800, fontSize: '1.1rem', marginBottom: 8 }}>
            {t('footerRetail')}
          </div>
          <p style={{ lineHeight: 1.65 }}>
            {t('footerDesc')}
          </p>
        </div>

        <div>
          <div style={{ color: '#f9fafb', fontWeight: 700, marginBottom: 10 }}>{t('shopAndAccount')}</div>
          <div style={{ display: 'grid', gap: 6 }}>
            <Link to="/">{t('storefront')}</Link>
            <Link to="/dashboard">{t('customerDashboard')}</Link>
            <Link to="/cart">{t('shoppingCart')}</Link>
            <Link to="/orders">{t('trackOrders')}</Link>
          </div>
        </div>

        <div>
          <div style={{ color: '#f9fafb', fontWeight: 700, marginBottom: 10 }}>{t('policiesHeading')}</div>
          <div style={{ display: 'grid', gap: 6 }}>
            <span>{t('policyDelivery')}</span>
            <span>{t('policyReturns')}</span>
            <span>{t('policyCashfree')}</span>
          </div>
        </div>

        <div>
          <div style={{ color: '#f9fafb', fontWeight: 700, marginBottom: 10 }}>{t('paymentsHeading')}</div>
          <p style={{ lineHeight: 1.7 }}>
            UPI (GPay, PhonePe, Paytm) • Debit &amp; Credit Cards • Net Banking • Cash on Delivery
          </p>
        </div>
      </div>

      <div
        className="container"
        style={{
          borderTop: '1px solid #1f2937',
          marginTop: 26,
          paddingTop: 16,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: 10,
          fontSize: '0.78rem',
          color: '#6b7280',
        }}
      >
        <span>© {new Date().getFullYear()} {t('footerCopyright')}.</span>
        <div style={{ display: 'flex', gap: 16 }}>
          <Link to="/admin/login" style={{ color: '#9ca3af' }}>{t('adminSellerPortal')}</Link>
          <span>{t('footerTagline')}</span>
        </div>
      </div>
    </footer>
  );
}
