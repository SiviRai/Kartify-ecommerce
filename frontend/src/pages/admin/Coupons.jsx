import React, { useEffect, useState } from 'react';
import { Plus, Power, Tag, Trash2 } from 'lucide-react';
import { adminApi } from '../../api/client';
import { useAdmin } from '../../context/AdminContext';
import Modal from '../../components/admin/Modal';
import StatusBadge from '../../components/admin/StatusBadge';

const INITIAL_FORM = {
  code: '',
  title: '',
  description: '',
  discountType: 'PERCENT',
  discountValue: '15',
  minOrderAmount: '499',
  maxDiscountAmount: '500',
  usageLimit: '500',
  validDays: '90',
};

export default function Coupons() {
  const { notify } = useAdmin();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const loadCoupons = async () => {
    setLoading(true);
    try {
      const list = await adminApi.coupons();
      setCoupons(Array.isArray(list) ? list : []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.createCoupon(form);
      notify(`Coupon ${form.code.toUpperCase()} created!`);
      setForm(INITIAL_FORM);
      setModalOpen(false);
      await loadCoupons();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (coupon) => {
    try {
      await adminApi.toggleCoupon(coupon.id);
      notify(`Coupon ${coupon.code} ${coupon.active ? 'paused' : 'activated'}`);
      await loadCoupons();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleDelete = async (coupon) => {
    try {
      await adminApi.deleteCoupon(coupon.id);
      notify(`Deleted coupon ${coupon.code}`);
      await loadCoupons();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <>
      <div className="adm-page-header">
        <div>
          <h1 className="adm-page-title">Promo Coupons Manager</h1>
          <p className="adm-page-subtitle">
            Create, activate, pause, and monitor promotional discount codes used at customer checkout.
          </p>
        </div>
        <button type="button" className="adm-btn adm-btn-primary" onClick={() => setModalOpen(true)}>
          <Plus size={16} /> Create Coupon
        </button>
      </div>

      <div className="adm-card">
        {loading ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--adm-text-muted)' }}>
            Loading promo coupons...
          </div>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Title &amp; Description</th>
                  <th>Discount</th>
                  <th>Min Order</th>
                  <th>Usage</th>
                  <th>Expires</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '4px 9px',
                          borderRadius: 6,
                          fontWeight: 800,
                          background: 'var(--adm-accent-soft)',
                          color: 'var(--adm-accent)',
                          letterSpacing: '0.04em',
                        }}
                      >
                        <Tag size={12} /> {c.code}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{c.title}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--adm-text-muted)' }}>{c.description}</div>
                    </td>
                    <td className="tabular" style={{ fontWeight: 700 }}>
                      {c.discountType === 'FLAT'
                        ? `₹${Number(c.discountValue).toLocaleString('en-IN')} Flat`
                        : `${Number(c.discountValue)}% (Max ₹${Number(c.maxDiscountAmount).toLocaleString('en-IN')})`}
                    </td>
                    <td className="tabular">₹{Number(c.minOrderAmount).toLocaleString('en-IN')}</td>
                    <td className="tabular">
                      {c.usedCount} / {c.usageLimit}
                    </td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--adm-text-muted)' }}>
                      {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString('en-IN') : 'Never'}
                    </td>
                    <td>
                      <StatusBadge status={c.active ? 'ACTIVE' : 'INACTIVE'} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          type="button"
                          className="adm-btn adm-btn-sm"
                          onClick={() => handleToggle(c)}
                          title={c.active ? 'Pause Coupon' : 'Activate Coupon'}
                        >
                          <Power size={14} /> {c.active ? 'Pause' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-sm adm-btn-danger"
                          onClick={() => handleDelete(c)}
                          title="Delete Coupon"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create New Promo Coupon"
        footer={null}
      >
        <form onSubmit={handleCreate} style={{ display: 'grid', gap: 12 }}>
          <div className="adm-form-grid">
            <div className="adm-field">
              <label>Coupon Code</label>
              <input
                className="adm-input"
                placeholder="e.g. SAVE200"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                required
              />
            </div>
            <div className="adm-field">
              <label>Discount Type</label>
              <select
                className="adm-select"
                value={form.discountType}
                onChange={(e) => setForm({ ...form, discountType: e.target.value })}
              >
                <option value="PERCENT">Percentage (%)</option>
                <option value="FLAT">Flat Amount (₹)</option>
              </select>
            </div>
          </div>

          <div className="adm-field">
            <label>Title</label>
            <input
              className="adm-input"
              placeholder="e.g. Weekend Mega Deal — 15% Off"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>

          <div className="adm-field">
            <label>Description</label>
            <input
              className="adm-input"
              placeholder="Short customer-facing offer summary"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="adm-form-grid">
            <div className="adm-field">
              <label>{form.discountType === 'FLAT' ? 'Discount (₹)' : 'Discount (%)'}</label>
              <input
                type="number"
                min="1"
                className="adm-input"
                value={form.discountValue}
                onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                required
              />
            </div>
            <div className="adm-field">
              <label>Max Discount Cap (₹)</label>
              <input
                type="number"
                min="1"
                className="adm-input"
                value={form.maxDiscountAmount}
                onChange={(e) => setForm({ ...form, maxDiscountAmount: e.target.value })}
                required
              />
            </div>
            <div className="adm-field">
              <label>Minimum Order (₹)</label>
              <input
                type="number"
                min="0"
                className="adm-input"
                value={form.minOrderAmount}
                onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
                required
              />
            </div>
            <div className="adm-field">
              <label>Usage Limit</label>
              <input
                type="number"
                min="1"
                className="adm-input"
                value={form.usageLimit}
                onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="adm-field">
            <label>Valid For (Days)</label>
            <input
              type="number"
              min="1"
              className="adm-input"
              value={form.validDays}
              onChange={(e) => setForm({ ...form, validDays: e.target.value })}
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
            <button type="button" className="adm-btn" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="adm-btn adm-btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Create Coupon'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
