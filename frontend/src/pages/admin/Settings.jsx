import React, { useState } from 'react';
import { Bell, Globe, Moon, Save, Store, Sun, User } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { SUPPORTED_LANGUAGES } from '../../utils/i18n';

export default function Settings() {
  const {
    adminProfile,
    setAdminProfile,
    storeInfo,
    setStoreInfo,
    darkMode,
    setDarkMode,
    language,
    setLanguage,
    t,
    compactTables,
    setCompactTables,
    notify,
  } = useAdmin();

  const [profileForm, setProfileForm] = useState(adminProfile);
  const [storeForm, setStoreForm] = useState(storeInfo);
  const [prefs, setPrefs] = useState({
    lowStockEmail: true,
    newOrderAlert: true,
    refundAlert: true,
    dailyDigest: false,
  });

  const handleSaveProfile = (e) => {
    e.preventDefault();
    setAdminProfile(profileForm);
    notify('Admin profile preferences saved');
  };

  const handleSaveStore = (e) => {
    e.preventDefault();
    setStoreInfo(storeForm);
    notify('Store configuration updated');
  };

  const handleSavePrefs = (e) => {
    e.preventDefault();
    notify('Notification preferences saved');
  };

  return (
    <>
      <div className="adm-page-header">
        <div>
          <h1 className="adm-page-title">{t('navSettings')}</h1>
          <p className="adm-page-subtitle">
            {t('settingsSubtitle')}
          </p>
        </div>
      </div>

      <div className="adm-grid-1-1">
        {/* Admin Profile */}
        <form className="adm-card" onSubmit={handleSaveProfile} style={{ display: 'grid', gap: 14 }}>
          <div className="adm-card-header" style={{ marginBottom: 0 }}>
            <h2 className="adm-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <User size={18} /> Admin Profile
            </h2>
          </div>

          <div className="adm-field">
            <label>Full Name</label>
            <input
              className="adm-input"
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
            />
          </div>

          <div className="adm-field">
            <label>Admin Email</label>
            <input
              type="email"
              className="adm-input"
              value={profileForm.email}
              onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
            />
          </div>

          <div className="adm-form-grid">
            <div className="adm-field">
              <label>Role</label>
              <input className="adm-input" value={profileForm.role} disabled />
            </div>
            <div className="adm-field">
              <label>Contact Phone</label>
              <input
                className="adm-input"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="adm-btn adm-btn-primary">
              <Save size={15} /> Save Profile
            </button>
          </div>
        </form>

        {/* Store Information */}
        <form className="adm-card" onSubmit={handleSaveStore} style={{ display: 'grid', gap: 14 }}>
          <div className="adm-card-header" style={{ marginBottom: 0 }}>
            <h2 className="adm-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Store size={18} /> Store Information
            </h2>
          </div>

          <div className="adm-field">
            <label>Store Name</label>
            <input
              className="adm-input"
              value={storeForm.storeName}
              onChange={(e) => setStoreForm({ ...storeForm, storeName: e.target.value })}
            />
          </div>

          <div className="adm-field">
            <label>Customer Support Email</label>
            <input
              type="email"
              className="adm-input"
              value={storeForm.supportEmail}
              onChange={(e) => setStoreForm({ ...storeForm, supportEmail: e.target.value })}
            />
          </div>

          <div className="adm-form-grid">
            <div className="adm-field">
              <label>Default Currency</label>
              <select
                className="adm-select"
                value={storeForm.currency}
                onChange={(e) => setStoreForm({ ...storeForm, currency: e.target.value })}
              >
                <option value="INR (₹)">INR (₹)</option>
                <option value="USD ($)">USD ($)</option>
              </select>
            </div>
            <div className="adm-field">
              <label>Low Stock Alert Threshold</label>
              <input
                type="number"
                className="adm-input"
                value={storeForm.lowStockThreshold}
                onChange={(e) =>
                  setStoreForm({ ...storeForm, lowStockThreshold: Number(e.target.value) || 0 })
                }
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="adm-btn adm-btn-primary">
              <Save size={15} /> Update Store Info
            </button>
          </div>
        </form>

        {/* Notification Preferences */}
        <form className="adm-card" onSubmit={handleSavePrefs} style={{ display: 'grid', gap: 12 }}>
          <div className="adm-card-header" style={{ marginBottom: 0 }}>
            <h2 className="adm-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Bell size={18} /> Notification Preferences
            </h2>
          </div>

          {[
            { key: 'lowStockEmail', label: 'Low Stock & Out-of-Stock Alerts', desc: 'Notify when any SKU falls below its stock threshold' },
            { key: 'newOrderAlert', label: 'High-Value Order Alerts', desc: 'Instant alert for orders above ₹25,000' },
            { key: 'refundAlert', label: 'Refund & Dispute Notifications', desc: 'Alert when a return or payment refund is initiated' },
            { key: 'dailyDigest', label: 'Daily Evening Revenue Digest', desc: 'Summary email at 8:00 PM IST' },
          ].map((item) => (
            <label
              key={item.key}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                padding: '10px 12px',
                borderRadius: 10,
                background: 'var(--adm-bg)',
                cursor: 'pointer',
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{item.label}</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--adm-text-muted)' }}>{item.desc}</div>
              </div>
              <input
                type="checkbox"
                checked={prefs[item.key]}
                onChange={(e) => setPrefs({ ...prefs, [item.key]: e.target.checked })}
                style={{ width: 17, height: 17, accentColor: '#2563eb' }}
              />
            </label>
          ))}

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
            <button type="submit" className="adm-btn adm-btn-primary">
              <Save size={15} /> Save Preferences
            </button>
          </div>
        </form>

        {/* Appearance */}
        <div className="adm-card" style={{ display: 'grid', gap: 14, alignContent: 'start' }}>
          <div className="adm-card-header" style={{ marginBottom: 0 }}>
            <h2 className="adm-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {darkMode ? <Moon size={18} /> : <Sun size={18} />} Appearance
            </h2>
          </div>

          <div
            style={{
              display: 'grid',
              gap: 10,
              padding: '12px 14px',
              borderRadius: 10,
              background: 'var(--adm-bg)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Globe size={16} color="var(--adm-accent)" />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{t('languageTitle')}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--adm-text-muted)' }}>
                  {t('languageDesc')}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {SUPPORTED_LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  className={`adm-pill-btn ${language === lang.code ? 'active' : ''}`}
                  style={{
                    border: '1px solid var(--adm-border)',
                    padding: '6px 11px',
                  }}
                  onClick={() => {
                    setLanguage(lang.code);
                    notify(`Language switched to ${lang.nativeLabel}`);
                  }}
                >
                  {lang.nativeLabel}
                </button>
              ))}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '12px 14px',
              borderRadius: 10,
              background: 'var(--adm-bg)',
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{t('displayTheme')}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--adm-text-muted)' }}>
                Switch between Crisp Light and Slate Dark surfaces
              </div>
            </div>
            <div className="adm-pills">
              <button
                type="button"
                className={`adm-pill-btn ${!darkMode ? 'active' : ''}`}
                onClick={() => {
                  setDarkMode(false);
                  notify('Switched to Light theme');
                }}
              >
                {t('light')}
              </button>
              <button
                type="button"
                className={`adm-pill-btn ${darkMode ? 'active' : ''}`}
                onClick={() => {
                  setDarkMode(true);
                  notify('Switched to Dark theme');
                }}
              >
                {t('dark')}
              </button>
            </div>
          </div>

          <label
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '12px 14px',
              borderRadius: 10,
              background: 'var(--adm-bg)',
              cursor: 'pointer',
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>Compact Table Density</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--adm-text-muted)' }}>
                Show denser data rows across Products, Orders, and Payments
              </div>
            </div>
            <input
              type="checkbox"
              checked={compactTables}
              onChange={(e) => {
                setCompactTables(e.target.checked);
                notify(`Compact density ${e.target.checked ? 'enabled' : 'disabled'}`);
              }}
              style={{ width: 17, height: 17, accentColor: '#2563eb' }}
            />
          </label>
        </div>
      </div>
    </>
  );
}
