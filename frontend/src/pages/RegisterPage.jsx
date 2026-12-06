import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, MailCheck } from 'lucide-react';
import { authApi } from '../api/client';
import { useApp } from '../context/AppContext';

export default function RegisterPage() {
  const { register, showToast } = useApp();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    username: '',
    phone: '',
    email: '',
    otp: '',
    password: '',
  });
  const [showPass, setShowPass] = useState(false);
  const [otpSentInfo, setOtpSentInfo] = useState(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async () => {
    setError('');
    if (!form.email.trim()) {
      setError('Please enter your email address first.');
      return;
    }
    setSendingOtp(true);
    try {
      const res = await authApi.sendRegisterOtp({
        email: form.email.trim(),
        username: form.username.trim(),
        fullName: form.fullName.trim(),
      });
      setOtpSentInfo(res);
      showToast(`Verification OTP sent to ${res.maskedEmail}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.otp.trim() || form.otp.trim().length !== 6) {
      setError('Please enter the 6-digit OTP sent to your email.');
      return;
    }
    setLoading(true);
    try {
      await register(form);
      navigate('/login', {
        state: { registeredMessage: 'Email verified & account created! Sign in with your email or username.' },
      });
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
              Looks like you&apos;re new here!
            </h2>
            <p style={{ color: '#9ca3af', marginTop: 12, fontSize: '0.9rem' }}>
              Sign up with your name, mobile number, and email to save delivery addresses, manage your cart, and track orders live.
            </p>
          </div>
          <div style={{ fontSize: '0.8rem', color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Lock size={14} /> Encrypted password protection
          </div>
        </div>

        <div className="auth-form-pane">
          <h1 style={{ fontSize: '1.35rem', fontWeight: 800 }}>Create Customer Account</h1>
          <p style={{ color: 'var(--muted)', fontSize: '0.88rem', marginTop: 4, marginBottom: 16 }}>
            Register once for faster checkout and order tracking.
          </p>

          {error && (
            <div style={{ background: '#fef2f2', color: 'var(--danger)', border: '1px solid #fecaca', padding: '10px 12px', borderRadius: 6, marginBottom: 14, fontSize: '0.86rem', fontWeight: 600 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                  Full Name
                </label>
                <input
                  className="text-input"
                  placeholder="First and last name"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  required
                />
              </div>

              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                  Username
                </label>
                <input
                  className="text-input"
                  placeholder="e.g. sivi_rai"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  required
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                Mobile Number
              </label>
              <input
                className="text-input"
                type="tel"
                placeholder="10-digit mobile number"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                required
              />
            </div>

            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                Email Address (OTP will be sent here) *
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="text-input"
                  type="email"
                  placeholder="you@gmail.com"
                  value={form.email}
                  onChange={(e) => {
                    setForm({ ...form, email: e.target.value });
                    if (otpSentInfo) setOtpSentInfo(null);
                  }}
                  required
                />
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ whiteSpace: 'nowrap' }}
                  disabled={sendingOtp}
                  onClick={handleSendOtp}
                >
                  {sendingOtp ? 'Sending...' : otpSentInfo ? 'Resend OTP' : 'Send Email OTP'}
                </button>
              </div>
            </div>

            {otpSentInfo && (
              <div style={{ background: 'var(--green-soft)', color: 'var(--green)', padding: '9px 12px', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                <MailCheck size={15} /> {otpSentInfo.message}
              </div>
            )}

            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                6-Digit Email OTP *
              </label>
              <input
                className="text-input tabular"
                maxLength={6}
                placeholder="Enter 6-digit OTP from your email inbox"
                style={{ letterSpacing: '0.16em', fontWeight: 700 }}
                value={form.otp}
                onChange={(e) => setForm({ ...form, otp: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                required
              />
            </div>

            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  className="text-input"
                  type={showPass ? 'text' : 'password'}
                  placeholder="At least 6 characters"
                  style={{ paddingRight: 40 }}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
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

            <button type="submit" className="btn btn-orange btn-block" style={{ marginTop: 4 }} disabled={loading}>
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <div style={{ textAlign: 'center', marginTop: 16, fontSize: '0.88rem' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--brand)', fontWeight: 700 }}>
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
