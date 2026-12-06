import React, { useMemo, useState } from 'react';
import { PackagePlus, Search } from 'lucide-react';
import { adminApi } from '../../api/client';
import { useAdmin } from '../../context/AdminContext';
import StatusBadge from '../../components/admin/StatusBadge';
import Modal from '../../components/admin/Modal';

export default function Inventory() {
  const { products, categories, notify, refreshAdminData } = useAdmin();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [adjustItem, setAdjustItem] = useState(null);
  const [newStock, setNewStock] = useState('');

  const getInventoryStatus = (item) => {
    const available = Math.max(0, item.stock - (item.reserved || 0));
    if (item.stock === 0 || available === 0) return 'OUT STOCK';
    if (item.stock <= (item.threshold || 5)) return 'LOW STOCK';
    return 'AVAILABLE';
  };

  const rows = useMemo(() => {
    return products
      .map((p) => {
        const reserved = p.reserved || 0;
        const available = Math.max(0, p.stock - reserved);
        const status =
          p.stock === 0
            ? 'OUT_OF_STOCK'
            : p.stock <= (p.threshold || 5)
            ? 'LOW_STOCK'
            : 'AVAILABLE';
        return { ...p, reserved, available, invStatus: status };
      })
      .filter((item) => {
        const q = search.trim().toLowerCase();
        const matchesQ =
          !q ||
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q);
        const matchesCat = catFilter === 'ALL' || item.category === catFilter;
        const matchesStatus = statusFilter === 'ALL' || item.invStatus === statusFilter;
        return matchesQ && matchesCat && matchesStatus;
      });
  }, [products, search, catFilter, statusFilter]);

  const openAdjust = (item) => {
    setAdjustItem(item);
    setNewStock(String(item.stock));
  };

  const saveStock = async (e) => {
    e.preventDefault();
    const val = Number(newStock);
    if (Number.isNaN(val) || val < 0) return;
    try {
      await adminApi.updateProduct(adjustItem.id, { stock: val });
      await refreshAdminData();
      notify(`Updated stock for ${adjustItem.name} to ${val} units`);
      setAdjustItem(null);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const availableCount = products.filter((p) => p.stock > (p.threshold || 5)).length;
  const lowCount = products.filter((p) => p.stock > 0 && p.stock <= (p.threshold || 5)).length;
  const outCount = products.filter((p) => p.stock === 0).length;

  return (
    <>
      <div className="adm-page-header">
        <div>
          <h1 className="adm-page-title">Inventory Monitoring</h1>
          <p className="adm-page-subtitle">
            Track current stock, reserved cart/order holds, thresholds, and restock alerts.
          </p>
        </div>
      </div>

      <section className="adm-kpi-grid-4">
        <div className="adm-kpi-card">
          <div className="adm-kpi-label">Tracked SKUs</div>
          <div className="adm-kpi-val">{products.length}</div>
        </div>
        <div className="adm-kpi-card">
          <div className="adm-kpi-label">Available SKUs</div>
          <div className="adm-kpi-val" style={{ color: '#059669' }}>{availableCount}</div>
        </div>
        <div className="adm-kpi-card">
          <div className="adm-kpi-label">Low Stock SKUs</div>
          <div className="adm-kpi-val" style={{ color: '#d97706' }}>{lowCount}</div>
        </div>
        <div className="adm-kpi-card">
          <div className="adm-kpi-label">Out of Stock SKUs</div>
          <div className="adm-kpi-val" style={{ color: '#dc2626' }}>{outCount}</div>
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
                placeholder="Search inventory product..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select className="adm-select" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
            <select className="adm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All Statuses</option>
              <option value="AVAILABLE">AVAILABLE</option>
              <option value="LOW_STOCK">LOW STOCK</option>
              <option value="OUT_OF_STOCK">OUT OF STOCK</option>
            </select>
          </div>
        </div>

        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Current Stock</th>
                <th>Reserved Stock</th>
                <th>Available Stock</th>
                <th>Low Stock Threshold</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <img src={item.image} alt={item.name} className="adm-thumb" />
                      <div>
                        <div style={{ fontWeight: 700 }}>{item.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)' }}>{item.id}</div>
                      </div>
                    </div>
                  </td>
                  <td>{item.category}</td>
                  <td className="adm-num">{item.stock}</td>
                  <td className="adm-num" style={{ color: 'var(--adm-text-muted)' }}>{item.reserved}</td>
                  <td className="adm-num">{item.available}</td>
                  <td className="adm-num">{item.threshold || 5} units</td>
                  <td>
                    <StatusBadge
                      status={item.invStatus}
                      label={getInventoryStatus(item) === 'OUT STOCK' ? 'OUT OF STOCK' : undefined}
                    />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="adm-btn adm-btn-sm"
                      onClick={() => openAdjust(item)}
                    >
                      <PackagePlus size={14} /> Restock
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(adjustItem)}
        onClose={() => setAdjustItem(null)}
        title={adjustItem ? `Update Stock — ${adjustItem.name}` : 'Update Stock'}
        footer={
          <>
            <button type="button" className="adm-btn" onClick={() => setAdjustItem(null)}>
              Cancel
            </button>
            <button type="submit" form="adm-stock-form" className="adm-btn adm-btn-primary">
              Update Stock
            </button>
          </>
        }
      >
        {adjustItem && (
          <form id="adm-stock-form" onSubmit={saveStock} style={{ display: 'grid', gap: 12 }}>
            <div style={{ fontSize: '0.86rem', color: 'var(--adm-text-muted)' }}>
              Current stock: <strong>{adjustItem.stock}</strong> | Reserved:{' '}
              <strong>{adjustItem.reserved || 0}</strong> | Low threshold:{' '}
              <strong>{adjustItem.threshold || 5}</strong>
            </div>
            <div className="adm-field">
              <label>New Stock Quantity</label>
              <input
                type="number"
                min="0"
                className="adm-input"
                value={newStock}
                onChange={(e) => setNewStock(e.target.value)}
                required
              />
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
