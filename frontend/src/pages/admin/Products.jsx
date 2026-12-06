import React, { useMemo, useState } from 'react';
import { Edit2, Plus, Power, Search, Star, Trash2 } from 'lucide-react';
import { adminApi } from '../../api/client';
import { useAdmin } from '../../context/AdminContext';
import { formatINR } from '../../data/mockData';
import StatusBadge from '../../components/admin/StatusBadge';
import Modal from '../../components/admin/Modal';

const EMPTY_FORM = {
  name: '',
  description: '',
  price: '',
  discount: '0',
  category: 'Electronics',
  brand: '',
  image: '',
  stock: '',
  rating: '4.5',
  status: 'ACTIVE',
};

export default function Products() {
  const { products, categories, globalSearch, notify, refreshAdminData } = useAdmin();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');
  const [stockFilter, setStockFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  const effectiveQuery = (search || globalSearch).trim().toLowerCase();

  const filteredProducts = useMemo(() => {
    let list = products.filter((p) => {
      const matchesQuery =
        !effectiveQuery ||
        p.name.toLowerCase().includes(effectiveQuery) ||
        p.id.toLowerCase().includes(effectiveQuery) ||
        p.brand.toLowerCase().includes(effectiveQuery);

      const matchesCat = catFilter === 'ALL' || p.category === catFilter;

      const matchesStock =
        stockFilter === 'ALL' ||
        (stockFilter === 'IN_STOCK' && p.stock > p.threshold) ||
        (stockFilter === 'LOW_STOCK' && p.stock > 0 && p.stock <= p.threshold) ||
        (stockFilter === 'OUT_OF_STOCK' && p.stock === 0);

      return matchesQuery && matchesCat && matchesStock;
    });

    if (sortBy === 'price_asc') list = [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price_desc') list = [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'stock_asc') list = [...list].sort((a, b) => a.stock - b.stock);
    if (sortBy === 'rating_desc') list = [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [products, effectiveQuery, catFilter, stockFilter, sortBy]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      description: product.description || '',
      price: String(product.price),
      discount: String(product.discount ?? 0),
      category: product.category,
      brand: product.brand || '',
      image: product.image || '',
      stock: String(product.stock),
      rating: String(product.rating ?? 4.5),
      status: product.status || 'ACTIVE',
    });
    setErrors({});
    setModalOpen(true);
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Product name is required.';
    if (!form.brand.trim()) e.brand = 'Brand name is required.';
    if (!form.description.trim() || form.description.trim().length < 10) {
      e.description = 'Description must be at least 10 characters.';
    }
    const priceNum = Number(form.price);
    if (!form.price || Number.isNaN(priceNum) || priceNum <= 0) {
      e.price = 'Price must be greater than 0.';
    }
    const discountNum = Number(form.discount);
    if (Number.isNaN(discountNum) || discountNum < 0 || discountNum > 90) {
      e.discount = 'Discount must be between 0 and 90%.';
    }
    const stockNum = Number(form.stock);
    if (form.stock === '' || Number.isNaN(stockNum) || stockNum < 0) {
      e.stock = 'Stock cannot be negative.';
    }
    const ratingNum = Number(form.rating);
    if (Number.isNaN(ratingNum) || ratingNum < 0 || ratingNum > 5) {
      e.rating = 'Rating must be between 0 and 5.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      category: form.category,
      brand: form.brand.trim(),
      imageUrl: form.image.trim() || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80',
      stock: Number(form.stock),
      active: form.status === 'ACTIVE',
    };

    try {
      if (editingId) {
        await adminApi.updateProduct(editingId, payload);
        notify(`Updated ${payload.name}`);
      } else {
        await adminApi.addProduct(payload);
        notify(`Added ${payload.name} to catalog`);
      }
      await refreshAdminData();
      setModalOpen(false);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const toggleStatus = async (product) => {
    const next = product.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await adminApi.updateProduct(product.id, { active: next === 'ACTIVE' });
      await refreshAdminData();
      notify(`${product.name} marked as ${next}`);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.deleteProduct(deleteTarget.id);
      await refreshAdminData();
      notify(`Deleted ${deleteTarget.name} and cleared from carts`);
      setDeleteTarget(null);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <>
      <div className="adm-page-header">
        <div>
          <h1 className="adm-page-title">Products</h1>
          <p className="adm-page-subtitle">
            Manage store catalog, pricing, discounts, stock levels, and active visibility.
          </p>
        </div>
        <button type="button" className="adm-btn adm-btn-primary" onClick={openAddModal}>
          <Plus size={16} /> Add Product
        </button>
      </div>

      <div className="adm-card">
        <div className="adm-toolbar">
          <div className="adm-toolbar-group" style={{ flex: 1 }}>
            <div style={{ position: 'relative', minWidth: 230, flex: '1 1 240px', maxWidth: 340 }}>
              <Search size={15} className="adm-search-icon" />
              <input
                type="search"
                className="adm-search-input"
                placeholder="Search by product name, ID or brand..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select className="adm-select" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>

            <select className="adm-select" value={stockFilter} onChange={(e) => setStockFilter(e.target.value)}>
              <option value="ALL">All Stock</option>
              <option value="IN_STOCK">In Stock</option>
              <option value="LOW_STOCK">Low Stock</option>
              <option value="OUT_OF_STOCK">Out of Stock</option>
            </select>
          </div>

          <div className="adm-toolbar-group">
            <select className="adm-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="newest">Sort: Default</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="stock_asc">Stock: Lowest First</option>
              <option value="rating_desc">Rating: Highest First</option>
            </select>
          </div>
        </div>

        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Product ID</th>
                <th>Image</th>
                <th>Product Name</th>
                <th>Category</th>
                <th>Price</th>
                <th>Discount</th>
                <th>Stock</th>
                <th>Rating</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', padding: 32, color: 'var(--adm-text-muted)' }}>
                    No products match your current search or filter.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => (
                  <tr key={p.id}>
                    <td className="adm-num" style={{ color: 'var(--adm-text-muted)' }}>
                      {p.id}
                    </td>
                    <td>
                      <img src={p.image} alt={p.name} className="adm-thumb" />
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{p.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)' }}>{p.brand}</div>
                    </td>
                    <td>{p.category}</td>
                    <td className="adm-num">{formatINR(p.price)}</td>
                    <td className="adm-num" style={{ color: '#059669' }}>
                      {p.discount}%
                    </td>
                    <td>
                      {p.stock === 0 ? (
                        <StatusBadge status="OUT_OF_STOCK" label="0 (Out)" />
                      ) : p.stock <= p.threshold ? (
                        <StatusBadge status="LOW_STOCK" label={`${p.stock} left`} />
                      ) : (
                        <span className="adm-num">{p.stock}</span>
                      )}
                    </td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                        <Star size={14} fill="#f59e0b" color="#f59e0b" /> {p.rating}
                      </span>
                    </td>
                    <td>
                      <StatusBadge status={p.status} />
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="adm-btn adm-btn-sm"
                          title="Edit product"
                          onClick={() => openEditModal(p)}
                        >
                          <Edit2 size={14} /> Edit
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-sm"
                          title={p.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                          onClick={() => toggleStatus(p)}
                        >
                          <Power size={14} />
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-sm adm-btn-danger"
                          title="Delete product"
                          onClick={() => setDeleteTarget(p)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Product' : 'Add New Product'}
        size="lg"
        footer={
          <>
            <button type="button" className="adm-btn" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="adm-product-form" className="adm-btn adm-btn-primary">
              {editingId ? 'Save Changes' : 'Create Product'}
            </button>
          </>
        }
      >
        <form id="adm-product-form" onSubmit={handleSaveProduct} style={{ display: 'grid', gap: 14 }}>
          <div className="adm-form-grid">
            <div className="adm-field">
              <label>Product Name *</label>
              <input
                className="adm-input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. iPhone 15 Pro"
              />
              {errors.name && <span className="adm-field-error">{errors.name}</span>}
            </div>

            <div className="adm-field">
              <label>Brand *</label>
              <input
                className="adm-input"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                placeholder="e.g. Apple"
              />
              {errors.brand && <span className="adm-field-error">{errors.brand}</span>}
            </div>

            <div className="adm-field">
              <label>Category</label>
              <select
                className="adm-select"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="adm-field">
              <label>Status</label>
              <select
                className="adm-select"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </div>

            <div className="adm-field">
              <label>Price (₹) *</label>
              <input
                type="number"
                className="adm-input"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="60000"
              />
              {errors.price && <span className="adm-field-error">{errors.price}</span>}
            </div>

            <div className="adm-field">
              <label>Discount (%)</label>
              <input
                type="number"
                className="adm-input"
                value={form.discount}
                onChange={(e) => setForm({ ...form, discount: e.target.value })}
                placeholder="10"
              />
              {errors.discount && <span className="adm-field-error">{errors.discount}</span>}
            </div>

            <div className="adm-field">
              <label>Stock *</label>
              <input
                type="number"
                className="adm-input"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                placeholder="25"
              />
              {errors.stock && <span className="adm-field-error">{errors.stock}</span>}
            </div>

            <div className="adm-field">
              <label>Rating (0 - 5)</label>
              <input
                type="number"
                step="0.1"
                className="adm-input"
                value={form.rating}
                onChange={(e) => setForm({ ...form, rating: e.target.value })}
                placeholder="4.6"
              />
              {errors.rating && <span className="adm-field-error">{errors.rating}</span>}
            </div>
          </div>

          <div className="adm-field">
            <label>Image URL (optional)</label>
            <input
              className="adm-input"
              value={form.image}
              onChange={(e) => setForm({ ...form, image: e.target.value })}
              placeholder="Leave blank to auto-generate product thumbnail"
            />
          </div>

          <div className="adm-field">
            <label>Description *</label>
            <textarea
              rows={3}
              className="adm-textarea"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Enter key specifications and product details..."
            />
            {errors.description && <span className="adm-field-error">{errors.description}</span>}
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Product"
        footer={
          <>
            <button type="button" className="adm-btn" onClick={() => setDeleteTarget(null)}>
              Cancel
            </button>
            <button type="button" className="adm-btn adm-btn-danger" onClick={confirmDelete}>
              Delete Product
            </button>
          </>
        }
      >
        <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--adm-text-muted)' }}>
          Are you sure you want to remove <strong>{deleteTarget?.name}</strong> from the store catalog?
        </p>
      </Modal>
    </>
  );
}
