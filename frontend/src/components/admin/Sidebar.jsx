import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  Boxes,
  CreditCard,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  ShoppingCart,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';

const NAV_ITEMS = [
  { to: '/admin', key: 'navDashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', key: 'navProducts', icon: Package },
  { to: '/admin/categories', key: 'navCategories', icon: FolderTree },
  { to: '/admin/inventory', key: 'navInventory', icon: Boxes },
  { to: '/admin/orders', key: 'navOrders', icon: ShoppingCart },
  { to: '/admin/users', key: 'navUsers', icon: Users },
  { to: '/admin/payments', key: 'navPayments', icon: CreditCard },
  { to: '/admin/coupons', key: 'navCoupons', icon: Tag },
  { to: '/admin/analytics', key: 'navAnalytics', icon: BarChart3 },
  { to: '/admin/settings', key: 'navSettings', icon: Settings },
];

export default function Sidebar({
  collapsed,
  mobileOpen,
  onCloseMobile,
  onLogoutClick,
}) {
  const { t } = useAdmin();
  return (
    <>
      {mobileOpen && (
        <div
          className="adm-drawer-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        className={`adm-sidebar ${collapsed ? 'collapsed' : ''} ${
          mobileOpen ? 'mobile-open' : ''
        }`}
      >
        <div className="adm-brand">
          <NavLink to="/admin" className="adm-brand-link" onClick={onCloseMobile}>
            <span className="adm-brand-logo">K</span>
            {!collapsed && (
              <span className="adm-brand-text">
                <span className="adm-brand-name">Kartify</span>
                <span className="adm-brand-sub">{t('adminConsole')}</span>
              </span>
            )}
          </NavLink>
          {mobileOpen && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation drawer"
              style={{
                border: 'none',
                background: 'transparent',
                color: '#cbd5e1',
                cursor: 'pointer',
                padding: 4,
              }}
            >
              <X size={18} />
            </button>
          )}
        </div>

        <nav className="adm-nav-list" aria-label="Admin Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const label = t(item.key);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onCloseMobile}
                title={collapsed ? label : undefined}
                className={({ isActive }) =>
                  `adm-nav-item ${isActive ? 'active' : ''}`
                }
              >
                <Icon size={18} style={{ flexShrink: 0 }} />
                {!collapsed && <span>{label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="adm-sidebar-footer">
          <button
            type="button"
            className="adm-nav-item adm-nav-logout"
            onClick={onLogoutClick}
            title={collapsed ? t('logout') : undefined}
          >
            <LogOut size={18} style={{ flexShrink: 0 }} />
            {!collapsed && <span>{t('logout')}</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
