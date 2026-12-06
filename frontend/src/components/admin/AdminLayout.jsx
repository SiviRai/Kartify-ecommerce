import React, { useState } from 'react';
import { Link, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AdminProvider, useAdmin } from '../../context/AdminContext';
import Sidebar from './Sidebar';
import AdminNavbar from './AdminNavbar';
import Modal from './Modal';
import '../../styles/admin.css';

function AdminShellInner() {
  const navigate = useNavigate();
  const { logout } = useApp();
  const { darkMode, compactTables, adminToast, notify } = useAdmin();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const handleToggleSidebar = () => {
    if (window.innerWidth <= 960) {
      setMobileOpen((v) => !v);
    } else {
      setCollapsed((v) => !v);
    }
  };

  const handleConfirmLogout = async () => {
    setLogoutModalOpen(false);
    await logout();
    notify('Signed out of Admin Console');
    navigate('/admin/login');
  };

  return (
    <div
      className={`adm-shell ${collapsed ? 'sidebar-collapsed' : ''} ${
        darkMode ? 'adm-dark' : ''
      } ${compactTables ? 'adm-compact' : ''}`}
    >
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onLogoutClick={() => setLogoutModalOpen(true)}
      />

      <div className="adm-main-wrap">
        <AdminNavbar
          onToggleSidebar={handleToggleSidebar}
          onLogoutClick={() => setLogoutModalOpen(true)}
        />

        {adminToast && (
          <div
            style={{
              position: 'fixed',
              bottom: 22,
              right: 22,
              zIndex: 120,
              background: adminToast.type === 'error' ? '#b91c1c' : '#0f172a',
              color: '#fff',
              padding: '10px 16px',
              borderRadius: 10,
              fontSize: '0.85rem',
              fontWeight: 600,
              boxShadow: '0 10px 25px rgba(15, 23, 42, 0.2)',
            }}
          >
            {adminToast.message}
          </div>
        )}

        <main className="adm-content">
          <Outlet />
        </main>
      </div>

      <Modal
        open={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        title="Confirm Admin Logout"
        footer={
          <>
            <button
              type="button"
              className="adm-btn"
              onClick={() => setLogoutModalOpen(false)}
            >
              Stay Signed In
            </button>
            <button
              type="button"
              className="adm-btn adm-btn-danger"
              onClick={handleConfirmLogout}
            >
              Logout
            </button>
          </>
        }
      >
        <p style={{ margin: 0, color: 'var(--adm-text-muted)', fontSize: '0.9rem' }}>
          You will be signed out of the Kartify Admin Console and returned to the Admin Login screen.
        </p>
      </Modal>
    </div>
  );
}

export default function AdminLayout() {
  const { user, logout } = useApp();
  const navigate = useNavigate();

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  if (user.role !== 'ADMIN') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f4f6f9', padding: 20 }}>
        <div style={{ maxWidth: 460, width: '100%', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 28, textAlign: 'center', boxShadow: '0 8px 24px rgba(15,23,42,0.06)' }}>
          <ShieldAlert size={42} color="#dc2626" style={{ marginBottom: 12 }} />
          <h1 style={{ fontSize: '1.35rem', fontWeight: 800, margin: '0 0 8px' }}>Access Denied</h1>
          <p style={{ color: '#64748b', fontSize: '0.92rem', margin: '0 0 20px' }}>
            Customer accounts cannot access the Admin Console. Please sign in with an administrator account.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/" className="adm-btn" style={{ textDecoration: 'none' }}>
              Back to Storefront
            </Link>
            <button
              type="button"
              className="adm-btn adm-btn-primary"
              onClick={async () => {
                await logout();
                navigate('/admin/login');
              }}
            >
              Sign In as Admin
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AdminProvider>
      <AdminShellInner />
    </AdminProvider>
  );
}
