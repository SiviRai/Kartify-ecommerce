import React, { useMemo, useState } from 'react';
import { Edit2, Eye, Search } from 'lucide-react';
import { adminApi } from '../../api/client';
import { useAdmin } from '../../context/AdminContext';
import { formatINR } from '../../data/mockData';
import StatusBadge from '../../components/admin/StatusBadge';
import Modal from '../../components/admin/Modal';

export default function Users() {
  const { users, globalSearch, notify, refreshAdminData } = useAdmin();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [selectedUser, setSelectedUser] = useState(null);
  const [editUser, setEditUser] = useState(null);
  const [editForm, setEditForm] = useState({ userId: '', username: '', email: '', role: 'CUSTOMER', fullName: '' });
  const [editError, setEditError] = useState('');
  const [saving, setSaving] = useState(false);

  const effectiveQuery = (search || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return users.filter((u) => {
      const qMatch =
        !effectiveQuery ||
        u.name.toLowerCase().includes(effectiveQuery) ||
        u.username.toLowerCase().includes(effectiveQuery) ||
        u.email.toLowerCase().includes(effectiveQuery) ||
        String(u.id).toLowerCase().includes(effectiveQuery);
      const rMatch = roleFilter === 'ALL' || u.role === roleFilter;
      return qMatch && rMatch;
    });
  }, [users, effectiveQuery, roleFilter]);

  const handleViewUser = async (u) => {
    try {
      const details = await adminApi.getUserById(u.id);
      setSelectedUser({
        ...u,
        username: details.username,
        email: details.email,
        role: details.role,
        name: details.fullName || details.username,
        registeredAt: details.createdAt ? new Date(details.createdAt).toLocaleString('en-IN') : u.registeredAt,
      });
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const openModifyUser = (u) => {
    setEditUser(u);
    setEditForm({
      userId: String(u.id),
      username: u.username,
      email: u.email,
      role: u.role,
      fullName: u.name,
    });
    setEditError('');
  };

  const handleSaveModify = async (e) => {
    e.preventDefault();
    setEditError('');
    setSaving(true);
    try {
      const updated = await adminApi.modifyUser(editForm);
      await refreshAdminData();
      notify(`Updated user #${updated.userId} (${updated.username})`);
      setEditUser(null);
    } catch (err) {
      setEditError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="adm-page-header">
        <div>
          <h1 className="adm-page-title">Users Management</h1>
          <p className="adm-page-subtitle">
            View and modify customer and administrator accounts. Passwords are never returned.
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
                placeholder="Search name, username, email or ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select className="adm-select" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="ALL">All Roles</option>
              <option value="CUSTOMER">CUSTOMER</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          </div>
        </div>

        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>User ID</th>
                <th>Profile</th>
                <th>Username</th>
                <th>Email</th>
                <th>Role</th>
                <th>Registration Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--adm-text-muted)' }}>
                    No users match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((u) => {
                  const initials = u.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <tr key={u.id}>
                      <td className="adm-num" style={{ color: 'var(--adm-text-muted)' }}>
                        #{u.id}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span
                            className="adm-avatar"
                            style={{ background: u.role === 'ADMIN' ? '#4f46e5' : '#0f172a' }}
                          >
                            {initials}
                          </span>
                          <span style={{ fontWeight: 700 }}>{u.name}</span>
                        </div>
                      </td>
                      <td style={{ color: 'var(--adm-text-muted)' }}>@{u.username}</td>
                      <td>{u.email}</td>
                      <td>
                        <StatusBadge status={u.role} />
                      </td>
                      <td style={{ color: 'var(--adm-text-muted)', whiteSpace: 'nowrap' }}>
                        {u.registeredAt}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="adm-btn adm-btn-sm"
                            onClick={() => handleViewUser(u)}
                          >
                            <Eye size={14} /> View
                          </button>
                          <button
                            type="button"
                            className="adm-btn adm-btn-sm"
                            onClick={() => openModifyUser(u)}
                          >
                            <Edit2 size={14} /> Modify
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View User Modal (No passwords shown) */}
      <Modal
        open={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title={selectedUser ? `User Profile — #${selectedUser.id}` : 'User Profile'}
        footer={
          <button type="button" className="adm-btn adm-btn-primary" onClick={() => setSelectedUser(null)}>
            Close
          </button>
        }
      >
        {selectedUser && (
          <div style={{ display: 'grid', gap: 12, fontSize: '0.88rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>{selectedUser.name}</div>
                <div style={{ color: 'var(--adm-text-muted)' }}>@{selectedUser.username}</div>
              </div>
              <StatusBadge status={selectedUser.role} />
            </div>

            <div className="adm-form-grid" style={{ padding: 12, borderRadius: 10, background: 'var(--adm-bg)' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', fontWeight: 600 }}>Email</div>
                <div style={{ fontWeight: 600, marginTop: 2 }}>{selectedUser.email}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', fontWeight: 600 }}>Joining Date</div>
                <div style={{ fontWeight: 600, marginTop: 2 }}>{selectedUser.registeredAt}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', fontWeight: 600 }}>Total Orders</div>
                <div style={{ fontWeight: 700, marginTop: 2 }} className="adm-num">
                  {selectedUser.ordersCount}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', fontWeight: 600 }}>Lifetime Spend</div>
                <div style={{ fontWeight: 700, marginTop: 2 }} className="adm-num">
                  {formatINR(selectedUser.totalSpent)}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Modify User Modal */}
      <Modal
        open={Boolean(editUser)}
        onClose={() => setEditUser(null)}
        title={editUser ? `Modify User — #${editUser.id}` : 'Modify User'}
        footer={
          <>
            <button type="button" className="adm-btn" onClick={() => setEditUser(null)}>
              Cancel
            </button>
            <button type="submit" form="adm-modify-user-form" className="adm-btn adm-btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </>
        }
      >
        <form id="adm-modify-user-form" onSubmit={handleSaveModify} style={{ display: 'grid', gap: 12 }}>
          {editError && (
            <div style={{ padding: '10px 12px', borderRadius: 8, background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', fontSize: '0.85rem', fontWeight: 600 }}>
              {editError}
            </div>
          )}
          <div className="adm-form-grid">
            <div className="adm-field">
              <label>Username</label>
              <input
                className="adm-input"
                value={editForm.username}
                onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
                required
              />
            </div>
            <div className="adm-field">
              <label>Email</label>
              <input
                type="email"
                className="adm-input"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                required
              />
            </div>
            <div className="adm-field">
              <label>Role</label>
              <select
                className="adm-select"
                value={editForm.role}
                onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
              >
                <option value="CUSTOMER">CUSTOMER</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
            <div className="adm-field">
              <label>Full Name</label>
              <input
                className="adm-input"
                value={editForm.fullName}
                onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
              />
            </div>
          </div>
        </form>
      </Modal>
    </>
  );
}
