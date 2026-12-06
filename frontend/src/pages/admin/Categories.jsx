import React, { useState } from 'react';
import { Edit2, Plus, Power, Search, Trash2 } from 'lucide-react';
import { adminApi } from '../../api/client';
import { useAdmin } from '../../context/AdminContext';
import StatusBadge from '../../components/admin/StatusBadge';
import Modal from '../../components/admin/Modal';

export default function Categories() {
  const { categories, setCategories, notify, refreshAdminData } = useAdmin();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('ACTIVE');
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = categories.filter(
    (c) =>
      c.name.toLowerCase().includes(search.trim().toLowerCase()) ||
      c.id.toLowerCase().includes(search.trim().toLowerCase())
  );

  const openAdd = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setStatus('ACTIVE');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditingId(cat.id);
    setName(cat.name);
    setDescription(cat.description || '');
    setStatus(cat.status);
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Category name is required.');
      return;
    }

    if (editingId) {
      setCategories((prev) =>
        prev.map((c) =>
          c.id === editingId
            ? { ...c, name: name.trim(), description: description.trim(), status }
            : c
        )
      );
      notify(`Updated category "${name.trim()}"`);
    } else {
      try {
        await adminApi.createCategory(name.trim());
        await refreshAdminData();
        notify(`Created category "${name.trim()}"`);
      } catch (err) {
        setError(err.message);
        return;
      }
    }
    setModalOpen(false);
  };

  const toggleStatus = (cat) => {
    const next = cat.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setCategories((prev) => prev.map((c) => (c.id === cat.id ? { ...c, status: next } : c)));
    notify(`${cat.name} is now ${next}`);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    setCategories((prev) => prev.filter((c) => c.id !== deleteTarget.id));
    notify(`Removed category "${deleteTarget.name}"`);
    setDeleteTarget(null);
  };

  return (
    <>
      <div className="adm-page-header">
        <div>
          <h1 className="adm-page-title">Categories</h1>
          <p className="adm-page-subtitle">
            Organize catalog departments, product counts, and active store shelves.
          </p>
        </div>
        <button type="button" className="adm-btn adm-btn-primary" onClick={openAdd}>
          <Plus size={16} /> Add Category
        </button>
      </div>

      <div className="adm-card">
        <div className="adm-toolbar">
          <div style={{ position: 'relative', width: 320, maxWidth: '100%' }}>
            <Search size={15} className="adm-search-icon" />
            <input
              type="search"
              className="adm-search-input"
              placeholder="Search category name or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span style={{ fontSize: '0.82rem', color: 'var(--adm-text-muted)', fontWeight: 600 }}>
            Showing {filtered.length} of {categories.length} categories
          </span>
        </div>

        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Category ID</th>
                <th>Category Name</th>
                <th>Number of Products</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((cat) => (
                <tr key={cat.id}>
                  <td className="adm-num" style={{ color: 'var(--adm-text-muted)' }}>
                    {cat.id}
                  </td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{cat.name}</div>
                    {cat.description && (
                      <div style={{ fontSize: '0.76rem', color: 'var(--adm-text-muted)' }}>
                        {cat.description}
                      </div>
                    )}
                  </td>
                  <td className="adm-num">{cat.productCount} products</td>
                  <td>
                    <StatusBadge status={cat.status} />
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="adm-btn adm-btn-sm"
                        onClick={() => openEdit(cat)}
                      >
                        <Edit2 size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        className="adm-btn adm-btn-sm"
                        onClick={() => toggleStatus(cat)}
                      >
                        <Power size={14} />{' '}
                        {cat.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        className="adm-btn adm-btn-sm adm-btn-danger"
                        onClick={() => setDeleteTarget(cat)}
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
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Category' : 'Add Category'}
        footer={
          <>
            <button type="button" className="adm-btn" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="adm-cat-form" className="adm-btn adm-btn-primary">
              {editingId ? 'Save Category' : 'Create Category'}
            </button>
          </>
        }
      >
        <form id="adm-cat-form" onSubmit={handleSave} style={{ display: 'grid', gap: 12 }}>
          <div className="adm-field">
            <label>Category Name *</label>
            <input
              className="adm-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Home Appliances"
            />
            {error && <span className="adm-field-error">{error}</span>}
          </div>
          <div className="adm-field">
            <label>Description</label>
            <textarea
              rows={2}
              className="adm-textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description..."
            />
          </div>
          <div className="adm-field">
            <label>Status</label>
            <select className="adm-select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Category"
        footer={
          <>
            <button type="button" className="adm-btn" onClick={() => setDeleteTarget(null)}>
              Cancel
            </button>
            <button type="button" className="adm-btn adm-btn-danger" onClick={confirmDelete}>
              Delete
            </button>
          </>
        }
      >
        <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--adm-text-muted)' }}>
          Delete category <strong>{deleteTarget?.name}</strong>? Existing products can be reassigned later.
        </p>
      </Modal>
    </>
  );
}
