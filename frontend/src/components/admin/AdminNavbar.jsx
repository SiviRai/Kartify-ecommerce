import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  ExternalLink,
  Headphones,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  User,
} from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';

export default function AdminNavbar({ onToggleSidebar, onLogoutClick }) {
  const navigate = useNavigate();
  const {
    adminProfile,
    globalSearch,
    setGlobalSearch,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    darkMode,
    toggleTheme,
    t,
  } = useAdmin();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const initials = adminProfile.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="adm-topbar">
      <div className="adm-topbar-left">
        <button
          type="button"
          className="adm-icon-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar menu"
        >
          <Menu size={18} />
        </button>

        <div className="adm-search-box">
          <Search size={16} className="adm-search-icon" />
          <input
            type="search"
            className="adm-search-input"
            placeholder={t('adminSearchPlaceholder')}
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && globalSearch.trim()) {
                navigate('/admin/orders');
              }
            }}
          />
        </div>
      </div>

      <div className="adm-topbar-right">
        <span
          style={{
            fontSize: '0.82rem',
            fontWeight: 700,
            color: 'var(--adm-text)',
            padding: '5px 10px',
            borderRadius: 8,
            background: 'var(--adm-accent-soft)',
          }}
        >
          {t('welcomeAdmin')}, admin
        </span>

        <Link to="/" className="adm-btn adm-btn-sm" title="View Customer Storefront">
          <ExternalLink size={14} />
          <span className="adm-profile-name">{t('storefront')}</span>
        </Link>

        <button
          type="button"
          className="adm-btn adm-btn-sm"
          onClick={toggleTheme}
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {darkMode ? <Sun size={14} color="#fbbf24" /> : <Moon size={14} />}
          <span className="adm-profile-name">{darkMode ? t('light') : t('dark')}</span>
        </button>

        <button
          type="button"
          className="adm-btn adm-btn-sm adm-btn-danger"
          onClick={onLogoutClick}
          title="Logout from Admin Console"
        >
          <LogOut size={14} />
          <span className="adm-profile-name">{t('logout')}</span>
        </button>

        {/* Notifications */}
        <div className="adm-dropdown-wrap" ref={notifRef}>
          <button
            type="button"
            className="adm-icon-btn"
            aria-label="Notifications"
            onClick={() => {
              setNotifOpen((v) => !v);
              setProfileOpen(false);
            }}
          >
            <Bell size={18} />
            {unreadCount > 0 && <span className="adm-notif-dot" />}
          </button>

          {notifOpen && (
            <div className="adm-dropdown-menu" style={{ minWidth: 300 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '6px 8px 10px',
                  borderBottom: '1px solid var(--adm-border-soft)',
                }}
              >
                <strong style={{ fontSize: '0.86rem' }}>
                  Notifications ({unreadCount})
                </strong>
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--adm-accent)',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Mark all read
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 6, maxHeight: 320, overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <div style={{ padding: '14px 10px', fontSize: '0.8rem', color: 'var(--adm-text-muted)', textAlign: 'center' }}>
                    No customer activity alerts yet.
                  </div>
                ) : (
                  notifications.map((item) => {
                    const isUnread = item.read === false || item.unread === true;
                    const timeLabel = item.createdAt
                      ? new Date(item.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
                      : (item.time || '');
                    return (
                      <button
                        type="button"
                        key={item.id}
                        onClick={() => {
                          if (markNotificationRead && item.id) markNotificationRead(item.id);
                          setNotifOpen(false);
                          if (String(item.referenceId || '').startsWith('ORD')) {
                            navigate('/admin/orders');
                          } else {
                            navigate('/admin/users');
                          }
                        }}
                        style={{
                          textAlign: 'left',
                          border: 'none',
                          cursor: 'pointer',
                          padding: '8px 10px',
                          borderRadius: 8,
                          background: isUnread ? 'var(--adm-accent-soft)' : 'transparent',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: '0.82rem', fontWeight: 600, color: 'var(--adm-text)' }}>
                          <span>{item.title}</span>
                          <span style={{ color: 'var(--adm-text-muted)', fontSize: '0.72rem', whiteSpace: 'nowrap' }}>{timeLabel}</span>
                        </div>
                        <div style={{ fontSize: '0.77rem', color: 'var(--adm-text-muted)', marginTop: 2 }}>
                          {item.message || item.detail}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Admin Profile Dropdown */}
        <div className="adm-dropdown-wrap" ref={profileRef}>
          <button
            type="button"
            className="adm-profile-trigger"
            onClick={() => {
              setProfileOpen((v) => !v);
              setNotifOpen(false);
            }}
          >
            <span className="adm-avatar">{initials || 'AD'}</span>
            <span className="adm-profile-name" style={{ textAlign: 'left', lineHeight: 1.15 }}>
              <span style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700 }}>
                {adminProfile.name}
              </span>
              <span style={{ display: 'block', fontSize: '0.7rem', color: 'var(--adm-text-muted)' }}>
                {adminProfile.role}
              </span>
            </span>
            <ChevronDown size={15} color="var(--adm-text-muted)" />
          </button>

          {profileOpen && (
            <div className="adm-dropdown-menu">
              <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--adm-border-soft)', marginBottom: 4 }}>
                <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{adminProfile.name}</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--adm-text-muted)' }}>{adminProfile.email}</div>
              </div>
              <Link
                to="/admin/settings"
                className="adm-dropdown-item"
                onClick={() => setProfileOpen(false)}
              >
                <User size={15} /> Admin Profile
              </Link>
              <Link
                to="/admin/settings"
                className="adm-dropdown-item"
                onClick={() => setProfileOpen(false)}
              >
                <Settings size={15} /> Store Settings
              </Link>
              <Link
                to="/help"
                className="adm-dropdown-item"
                onClick={() => setProfileOpen(false)}
              >
                <Headphones size={15} /> Help Center &amp; Support
              </Link>
              <button
                type="button"
                className="adm-dropdown-item"
                style={{ color: 'var(--adm-danger)' }}
                onClick={() => {
                  setProfileOpen(false);
                  onLogoutClick();
                }}
              >
                <LogOut size={15} /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
