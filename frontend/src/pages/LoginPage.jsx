import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, ShoppingBag } from 'lucide-react';
import { useApp } from '../context/AppContext';
import ForgotPasswordPanel from '../components/ForgotPasswordPanel';

export default function LoginPage() {
  const { login, showToast } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const [forgotMode, setForgotMode] = useState(false);
  const [loading, setLoading] = useState(false);

  const infoMessage = resetMessage || location.state?.registeredMessage || '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(username, password);
      if (user.role === 'ADMIN') {
        navigate('/admin');
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoCustomer = async () => {
    setError('');
    setLoading(true);
    try {
      await login('aarav_sharma', 'customer123');
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container page-section">
      <div className="auth-split">
        <div className="auth-aside">
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.35rem', letterSpacing: '-0.02em' }}>
              Kartify Customer
            </div>
            <h2 style={{ fontSize: '1.5rem', marginTop: 28, lineHeight: 1.3 }}>
              Get access to your Orders, Wishlist and Personalized Cart.
            </h2>
            <p style={{ color: '#9ca3af', marginTop: 12, fontSize: '0.9rem' }}>
              Shop verified electronics, fashion, footwear, and gifts with UPI, Cards, Net Banking, or Cash on Delivery.
            </p>
          </div>
          <div style={{ fontSize: '0.8rem', color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Lock size={14} /> Secure customer login session
          </div>
        </div>

        <div className="auth-form-pane">
          {forgotMode ? (
            <ForgotPasswordPanel
              portal="CUSTOMER"
              initialIdentifier={username}
              onBack={() => setForgotMode(false)}
              onSuccess={(resetUser, msg) => {
                setForgotMode(false);
                setUsername(resetUser);
                setPassword('');
                setError('');
                setResetMessage(msg);
                showToast('Password reset successful!');
              }}
            />
          ) : (
            <>
              <h1 style={{ fontSize: '1.35rem', fontWeight: 800 }}>Customer Sign In</h1>
              <p style={{ color: 'var(--muted)', fontSize: '0.88rem', marginTop: 4, marginBottom: 18 }}>
                Sign in with your email address or username.
              </p>

              {infoMessage && (
                <div style={{ background: 'var(--green-soft)', color: 'var(--green)', padding: '10px 12px', borderRadius: 6, marginBottom: 14, fontSize: '0.86rem', fontWeight: 600 }}>
                  {infoMessage}
                </div>
              )}

              {error && (
                <div style={{ background: '#fef2f2', color: 'var(--danger)', border: '1px solid #fecaca', padding: '10px 12px', borderRadius: 6, marginBottom: 14, fontSize: '0.86rem', fontWeight: 600 }}>
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 5 }}>
                    Email or Username
                  </label>
                  <input
                    className="text-input"
                    type="text"
                    placeholder="Enter your email or username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                    <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setForgotMode(true);
                      }}
                      style={{ border: 'none', background: 'transparent', color: 'var(--brand)', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <input
                      className="text-input"
                      type={showPass ? 'text' : 'password'}
                      placeholder="Enter your password"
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

                <button type="submit" className="btn btn-orange btn-block" disabled={loading}>
                  {loading ? 'Signing In...' : 'Sign In'}
                </button>
              </form>

              <div style={{ margin: '18px 0 12px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
                <span style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 600 }}>New to Kartify?</span>
                <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
              </div>

              <Link to="/register" className="btn btn-outline btn-block">
                Create your Kartify account
              </Link>

              <div style={{ marginTop: 16, textAlign: 'center' }}>
                <button
                  type="button"
                  onClick={handleDemoCustomer}
                  disabled={loading}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--brand)',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <ShoppingBag size={14} /> Quick Try: Sign in as Demo Customer
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
