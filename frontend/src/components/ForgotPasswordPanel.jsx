import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, MailCheck } from 'lucide-react';
import { authApi } from '../api/client';

export default function ForgotPasswordPanel({
  portal = 'CUSTOMER',
  initialIdentifier = '',
  onBack,
  onSuccess,
}) {
  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [otpInfo, setOtpInfo] = useState(null);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestOtp = async (e) => {
    if (e) e.preventDefault();
    setError('');
    if (!identifier.trim()) {
      setError('Please enter your username or email.');
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.requestResetOtp({
        identifier: identifier.trim(),
        portal,
      });
      setOtpInfo(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    if (!otp.trim() || otp.trim().length !== 6) {
      setError('Please enter the 6-digit OTP.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.resetPassword({
        identifier: identifier.trim(),
        otp: otp.trim(),
        newPassword,
      });
      onSuccess(
        otpInfo?.username || identifier.trim(),
        res.message || 'Password reset successful! Sign in with your new password.'
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        style={{
          border: 'none',
          background: 'transparent',
          color: 'var(--brand)',
          fontSize: '0.84rem',
          fontWeight: 600,
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          marginBottom: 12,
          padding: 0,
        }}
      >
        <ArrowLeft size={14} /> Back to Sign In
      </button>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
        <KeyRound size={20} color="var(--brand)" />
        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>
          {portal === 'ADMIN' ? 'Reset Admin Password' : 'Reset Your Password'}
        </h2>
      </div>
      <p style={{ color: 'var(--muted)', fontSize: '0.85rem', marginBottom: 16 }}>
        Verify your identity with a 6-digit OTP to set a new password.
      </p>

      {error && (
        <div
          style={{
            background: '#fef2f2',
            color: 'var(--danger)',
            border: '1px solid #fecaca',
            padding: '10px 12px',
            borderRadius: 6,
            marginBottom: 14,
            fontSize: '0.84rem',
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      {!otpInfo ? (
        <form onSubmit={handleRequestOtp} style={{ display: 'grid', gap: 13 }}>
          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 5 }}>
              Registered Username or Email
            </label>
            <input
              className="text-input"
              placeholder={portal === 'ADMIN' ? 'e.g. kartify_admin or admin@kartify.in' : 'Enter your username or email'}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Sending OTP...' : 'Send Reset OTP'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleResetPassword} style={{ display: 'grid', gap: 12 }}>
          <div
            style={{
              background: 'var(--green-soft)',
              border: '1px solid var(--border-strong)',
              color: 'var(--green)',
              padding: '10px 12px',
              borderRadius: 8,
              fontSize: '0.82rem',
              display: 'grid',
              gap: 4,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                <MailCheck size={15} /> OTP sent to {otpInfo.maskedEmail}
              </span>
              <button
                type="button"
                onClick={handleRequestOtp}
                disabled={loading}
                style={{ border: 'none', background: 'transparent', color: 'var(--brand)', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}
              >
                Resend OTP
              </button>
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
              Check your email inbox (or Spam folder) for the 6-digit OTP (valid 10 minutes).
            </div>
          </div>

          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
              Enter 6-Digit OTP *
            </label>
            <input
              className="text-input tabular"
              maxLength={6}
              placeholder="e.g. 482910"
              style={{ letterSpacing: '0.18em', fontWeight: 700 }}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              required
            />
          </div>

          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
              New Password *
            </label>
            <div style={{ position: 'relative' }}>
              <input
                className="text-input"
                type={showPass ? 'text' : 'password'}
                placeholder="At least 6 characters"
                style={{ paddingRight: 40 }}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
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

          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
              Confirm New Password *
            </label>
            <input
              className="text-input"
              type={showPass ? 'text' : 'password'}
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Resetting Password...' : 'Reset Password'}
          </button>
        </form>
      )}
    </div>
  );
}
