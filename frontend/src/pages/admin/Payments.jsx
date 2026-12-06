import React, { useMemo, useState } from 'react';
import { Eye, Search, ShieldCheck } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { formatINR } from '../../data/mockData';
import StatusBadge from '../../components/admin/StatusBadge';
import Modal from '../../components/admin/Modal';

const LIVE_PAYMENT_FILTERS = ['ALL', 'SUCCESS', 'PAID', 'PENDING', 'PENDING_COD', 'FAILED'];

export default function Payments() {
  const { payments, globalSearch } = useAdmin();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedTxn, setSelectedTxn] = useState(null);

  const liveCounts = useMemo(() => {
    let successful = 0;
    let failed = 0;
    let pending = 0;
    payments.forEach((p) => {
      const st = String(p.status).toUpperCase();
      if (st === 'SUCCESS' || st === 'PAID') successful++;
      else if (st === 'FAILED') failed++;
      else pending++;
    });
    return { successful, failed, pending, total: payments.length };
  }, [payments]);

  const effectiveQuery = (search || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return payments.filter((p) => {
      const qMatch =
        !effectiveQuery ||
        p.transactionId.toLowerCase().includes(effectiveQuery) ||
        p.orderId.toLowerCase().includes(effectiveQuery) ||
        p.customer.toLowerCase().includes(effectiveQuery) ||
        p.method.toLowerCase().includes(effectiveQuery);
      const sMatch = statusFilter === 'ALL' || p.status === statusFilter;
      const dMatch = !dateFilter || p.date === dateFilter;
      return qMatch && sMatch && dMatch;
    });
  }, [payments, effectiveQuery, statusFilter, dateFilter]);

  return (
    <>
      <div className="adm-page-header">
        <div>
          <h1 className="adm-page-title">Payments &amp; Transactions</h1>
          <p className="adm-page-subtitle">
            Monitor gateway settlements and refunds. Sensitive card/bank credentials are never stored or displayed.
          </p>
        </div>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '7px 12px',
            borderRadius: 8,
            background: '#ecfdf5',
            border: '1px solid #a7f3d0',
            color: '#047857',
            fontSize: '0.8rem',
            fontWeight: 700,
          }}
        >
          <ShieldCheck size={15} /> PCI-Safe Masked Logs
        </span>
      </div>

      <section className="adm-kpi-grid-4">
        <div className="adm-kpi-card">
          <div className="adm-kpi-label">Total Transactions</div>
          <div className="adm-kpi-val">
            {liveCounts.total.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="adm-kpi-card">
          <div className="adm-kpi-label">Successful / Paid</div>
          <div className="adm-kpi-val" style={{ color: '#059669' }}>
            {liveCounts.successful.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="adm-kpi-card">
          <div className="adm-kpi-label">Failed Payments</div>
          <div className="adm-kpi-val" style={{ color: '#dc2626' }}>
            {liveCounts.failed.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="adm-kpi-card">
          <div className="adm-kpi-label">Pending Payments</div>
          <div className="adm-kpi-val" style={{ color: '#d97706' }}>
            {liveCounts.pending.toLocaleString('en-IN')}
          </div>
        </div>
      </section>

      <div className="adm-card">
        <div className="adm-toolbar">
          <div className="adm-toolbar-group" style={{ flex: 1 }}>
            <div style={{ position: 'relative', minWidth: 220, flex: '1 1 240px', maxWidth: 340 }}>
              <Search size={15} className="adm-search-icon" />
              <input
                type="search"
                className="adm-search-input"
                placeholder="Search TXN ID, Order ID, customer, method..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="adm-pills">
              {LIVE_PAYMENT_FILTERS.map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`adm-pill-btn ${statusFilter === st ? 'active' : ''}`}
                  onClick={() => setStatusFilter(st)}
                >
                  {st === 'ALL' ? 'All' : st.replaceAll('_', ' ')}
                </button>
              ))}
            </div>

            <input
              type="date"
              className="adm-input"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter by payment date"
            />
          </div>
        </div>

        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Transaction ID</th>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Amount</th>
                <th>Payment Method</th>
                <th>Payment Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 32, color: 'var(--adm-text-muted)' }}>
                    No transactions match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((txn) => (
                  <tr key={txn.transactionId}>
                    <td className="adm-num">{txn.transactionId}</td>
                    <td className="adm-num" style={{ color: 'var(--adm-accent)' }}>
                      {txn.orderId}
                    </td>
                    <td style={{ fontWeight: 600 }}>{txn.customer}</td>
                    <td className="adm-num">{formatINR(txn.amount)}</td>
                    <td>{txn.method}</td>
                    <td>
                      <StatusBadge status={txn.status} />
                    </td>
                    <td style={{ color: 'var(--adm-text-muted)', whiteSpace: 'nowrap' }}>
                      {txn.displayDate}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="adm-btn adm-btn-sm"
                        onClick={() => setSelectedTxn(txn)}
                      >
                        <Eye size={14} /> Receipt
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Safe Transaction Receipt Modal */}
      <Modal
        open={Boolean(selectedTxn)}
        onClose={() => setSelectedTxn(null)}
        title={selectedTxn ? `Transaction ${selectedTxn.transactionId}` : 'Transaction'}
        footer={
          selectedTxn && (
            <button
              type="button"
              className="adm-btn adm-btn-primary"
              onClick={() => setSelectedTxn(null)}
            >
              Close
            </button>
          )
        }
      >
        {selectedTxn && (
          <div style={{ display: 'grid', gap: 12, fontSize: '0.88rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', fontWeight: 600 }}>
                  AMOUNT SETTLED
                </div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800 }} className="adm-num">
                  {formatINR(selectedTxn.amount)}
                </div>
              </div>
              <StatusBadge status={selectedTxn.status} />
            </div>

            <div className="adm-form-grid" style={{ padding: 12, borderRadius: 10, background: 'var(--adm-bg)' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)' }}>Order Reference</div>
                <div style={{ fontWeight: 700 }}>{selectedTxn.orderId}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)' }}>Customer</div>
                <div style={{ fontWeight: 700 }}>{selectedTxn.customer}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)' }}>Payment Method</div>
                <div style={{ fontWeight: 600 }}>{selectedTxn.method}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)' }}>Timestamp</div>
                <div style={{ fontWeight: 600 }}>{selectedTxn.displayDate}</div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
