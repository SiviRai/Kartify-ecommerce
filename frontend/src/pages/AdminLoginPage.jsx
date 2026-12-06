import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, Moon, ShieldCheck, Sun, UserPlus } from 'lucide-react';
import { authApi } from '../api/client';
import { useApp } from '../context/AppContext';
import ForgotPasswordPanel from '../components/ForgotPasswordPanel';

export default function AdminLoginPage() {
  const { login, logout, showToast, theme, toggleTheme } = useApp();
  const navigate = useNavigate();

  const [mode, setMode] = useState('LOGIN'); // 'LOGIN' | 'REGISTER' | 'FORGOT'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const [regForm, setRegForm] = useState({
    fullName: '',
    username: '',
    email: '',
    phone: '',
    otp: '',
    password: '',
    confirmPassword: '',
  });
  const [showRegPass, setShowRegPass] = useState(false);
  const [regOtpInfo, setRegOtpInfo] = useState(null);
  const [sendingRegOtp, setSendingRegOtp] = useState(false);

  const signInAdmin = async (u, p) => {
    setError('');
    setInfoMsg('');
    if (!u.trim() || !p.trim()) {
      setError('Please enter admin username and password.');
      return;
    }
    setLoading(true);
    try {
      const user = await login(u.trim(), p, { requireAdmin: true });
      if (user.role !== 'ADMIN') {
        await logout();
        setError('Access denied');
        return;
      }
      navigate('/admin');
    } catch (err) {
      setError(err.message || 'Invalid admin credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    signInAdmin(username, password);
  };

  const handleSendAdminRegOtp = async () => {
    setError('');
    setInfoMsg('');
    if (!regForm.email.trim()) {
      setError('Please enter your admin email address first.');
      return;
    }
    setSendingRegOtp(true);
    try {
      const res = await authApi.sendRegisterOtp({
        email: regForm.email.trim(),
        username: regForm.username.trim(),
        fullName: regForm.fullName.trim(),
      });
      setRegOtpInfo(res);
      showToast(`Admin verification OTP sent to ${res.maskedEmail}`);
    } catch (err) {
      setError(err.message || 'Failed to send email OTP.');
    } finally {
      setSendingRegOtp(false);
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    if (!regForm.otp.trim() || regForm.otp.trim().length !== 6) {
      setError('Please enter the 6-digit OTP sent to your email.');
      return;
    }
    if (regForm.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (regForm.password !== regForm.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const created = await authApi.registerAdmin({
        fullName: regForm.fullName.trim(),
        username: regForm.username.trim(),
        email: regForm.email.trim(),
        phone: regForm.phone.trim(),
        otp: regForm.otp.trim(),
        password: regForm.password,
      });
      await login(created.username, regForm.password, { requireAdmin: true });
      showToast(`Admin account @${created.username} verified & created!`);
      navigate('/admin');
    } catch (err) {
      setError(err.message || 'Could not create admin account.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setInfoMsg('');
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--ink)' }}>
      <header style={{ background: '#0f172a', color: '#fff', padding: '14px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 800, fontSize: '1.1rem' }}>
          <span className="brand-mark">K</span>
          <span>Kartify Seller Central</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark or light theme"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 8,
              border: '1px solid #334155',
              background: '#1e293b',
              color: '#f8fafc',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {theme === 'dark' ? <Sun size={15} color="#fbbf24" /> : <Moon size={15} />}
            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
          <Link to="/" style={{ color: '#cbd5e1', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <ArrowLeft size={15} /> Back to Storefront
          </Link>
        </div>
      </header>

      <div className="container page-section" style={{ paddingTop: 32 }}>
        <div className="auth-split">
          <div className="auth-aside" style={{ background: '#0f172a' }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.35rem', letterSpacing: '-0.02em' }}>
                Kartify Operations
              </div>
              <h2 style={{ fontSize: '1.5rem', marginTop: 28, lineHeight: 1.3 }}>
                Store Admin &amp; Fulfillment Console
              </h2>
              <p style={{ color: '#94a3b8', marginTop: 12, fontSize: '0.9rem' }}>
                Manage catalog inventory, categories, pricing, live MySQL revenue analytics, customers, OTP deliveries, and real-time notifications.
              </p>
            </div>
            <div style={{ fontSize: '0.8rem', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Lock size={14} /> Restricted to ADMIN accounts
            </div>
          </div>

          <div className="auth-form-pane">
            {mode !== 'FORGOT' && (
              <div style={{ display: 'flex', gap: 8, marginBottom: 16, borderBottom: '1px solid var(--border)', paddingBottom: 12 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${mode === 'LOGIN' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => switchMode('LOGIN')}
                >
                  <ShieldCheck size={14} /> Admin Sign In
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${mode === 'REGISTER' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => switchMode('REGISTER')}
                >
                  <UserPlus size={14} /> Create Admin Account
                </button>
              </div>
            )}

            {mode === 'FORGOT' ? (
              <ForgotPasswordPanel
                portal="ADMIN"
                initialIdentifier={username}
                onBack={() => switchMode('LOGIN')}
                onSuccess={(resetUser, msg) => {
                  setMode('LOGIN');
                  setUsername(resetUser);
                  setPassword('');
                  setError('');
                  setInfoMsg(msg);
                  showToast('Admin password reset successful!');
                }}
              />
            ) : mode === 'REGISTER' ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <UserPlus size={20} color="var(--brand)" />
                  <h1 style={{ fontSize: '1.3rem', fontWeight: 800 }}>Create Admin Account</h1>
                </div>
                <p style={{ color: 'var(--muted)', fontSize: '0.86rem', marginBottom: 14 }}>
                  Register your own store administrator ID to sign in and manage Kartify.
                </p>

                {error && (
                  <div style={{ background: '#fef2f2', color: 'var(--danger)', border: '1px solid #fecaca', padding: '10px 12px', borderRadius: 6, marginBottom: 12, fontSize: '0.86rem', fontWeight: 600 }}>
                    {error}
                  </div>
                )}

                <form onSubmit={handleCreateAdmin} style={{ display: 'grid', gap: 11 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Full Name *</label>
                      <input
                        className="text-input"
                        placeholder="Your full name"
                        value={regForm.fullName}
                        onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Admin Username *</label>
                      <input
                        className="text-input"
                        placeholder="e.g. priya_admin"
                        value={regForm.username}
                        onChange={(e) => setRegForm({ ...regForm, username: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Email (OTP sent here) *</label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        type="email"
                        className="text-input"
                        placeholder="you@gmail.com"
                        value={regForm.email}
                        onChange={(e) => {
                          setRegForm({ ...regForm, email: e.target.value });
                          if (regOtpInfo) setRegOtpInfo(null);
                        }}
                        required
                      />
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ whiteSpace: 'nowrap' }}
                        disabled={sendingRegOtp}
                        onClick={handleSendAdminRegOtp}
                      >
                        {sendingRegOtp ? 'Sending...' : regOtpInfo ? 'Resend' : 'Send OTP'}
                      </button>
                    </div>
                  </div>

                  {regOtpInfo && (
                    <div style={{ background: 'var(--green-soft)', color: 'var(--green)', padding: '8px 10px', borderRadius: 6, fontSize: '0.8rem', fontWeight: 600 }}>
                      {regOtpInfo.message}
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>6-Digit Email OTP *</label>
                      <input
                        className="text-input tabular"
                        maxLength={6}
                        placeholder="OTP from email"
                        style={{ letterSpacing: '0.16em', fontWeight: 700 }}
                        value={regForm.otp}
                        onChange={(e) => setRegForm({ ...regForm, otp: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                        required
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Phone</label>
                      <input
                        className="text-input"
                        placeholder="10-digit mobile"
                        value={regForm.phone}
                        onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Password *</label>
                      <div style={{ position: 'relative' }}>
                        <input
                          className="text-input"
                          type={showRegPass ? 'text' : 'password'}
                          placeholder="Min 6 characters"
                          style={{ paddingRight: 36 }}
                          value={regForm.password}
                          onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPass((v) => !v)}
                          aria-label="Toggle password visibility"
                          style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'transparent', color: 'var(--muted)', cursor: 'pointer' }}
                        >
                          {showRegPass ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Confirm Password *</label>
                      <input
                        className="text-input"
                        type={showRegPass ? 'text' : 'password'}
                        placeholder="Re-enter password"
                        value={regForm.confirmPassword}
                        onChange={(e) => setRegForm({ ...regForm, confirmPassword: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                    {loading ? 'Creating Admin Account...' : 'Create Admin Account & Open Console'}
                  </button>
                </form>
              </>
            ) : (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <ShieldCheck size={20} color="var(--brand)" />
                  <h1 style={{ fontSize: '1.3rem', fontWeight: 800 }}>Admin Sign In</h1>
                </div>
                <p style={{ color: 'var(--muted)', fontSize: '0.86rem', marginBottom: 18 }}>
                  Enter your store administrator credentials.
                </p>

                {infoMsg && (
                  <div style={{ background: 'var(--green-soft)', color: 'var(--green)', padding: '10px 12px', borderRadius: 6, marginBottom: 14, fontSize: '0.86rem', fontWeight: 600 }}>
                    {infoMsg}
                  </div>
                )}

                {error && (
                  <div style={{ background: '#fef2f2', color: 'var(--danger)', border: '1px solid #fecaca', padding: '10px 12px', borderRadius: 6, marginBottom: 14, fontSize: '0.86rem', fontWeight: 600 }}>
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 13 }}>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                      Admin Username or Email
                    </label>
                    <input
                      className="text-input"
                      placeholder="e.g. kartify_admin"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => switchMode('FORGOT')}
                        style={{ border: 'none', background: 'transparent', color: 'var(--brand)', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <div style={{ position: 'relative' }}>
                      <input
                        className="text-input"
                        type={showPass ? 'text' : 'password'}
                        placeholder="Enter admin password"
                        style={{ paddingRight: 40 }}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((v) => !v)}
                        aria-label="Toggle password visibility"
                        style={{
                          position: 'absolute',
                          right: 10,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          border: 'none',
                          background: 'transparent',
                          color: 'var(--muted)',
                          cursor: 'pointer',
                        }}
                      >
                        {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                    {loading ? 'Signing In...' : 'Open Admin Console'}
                  </button>
                </form>

                <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={loading}
                    onClick={() => signInAdmin('kartify_admin', 'admin123')}
                  >
                    Demo Admin Login
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={loading}
                    onClick={() => switchMode('REGISTER')}
                  >
                    <UserPlus size={14} /> New Admin Account
                  </button>
                  <Link to="/login" style={{ fontSize: '0.84rem', color: 'var(--brand)', fontWeight: 600 }}>
                    Not an admin? Login as user
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
