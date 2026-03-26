'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

type Step = 'register' | 'verify';

export default function Register() {
  const [step, setStep] = useState<Step>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setError(''); setLoading(true);
    const res = await fetch('/api/auth/register', {
      method: 'POST', body: JSON.stringify({ name, email, password, currency }),
      headers: { 'Content-Type': 'application/json' }
    });
    const data = await res.json(); setLoading(false);
    if (!res.ok) { setError(data.error || 'Registration failed'); return; }
    if (data.requireEmailVerification) setStep('verify');
    else router.push('/dashboard');
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setLoading(true);
    const res = await fetch('/api/auth/verify', {
      method: 'POST', body: JSON.stringify({ email, otp }),
      headers: { 'Content-Type': 'application/json' }
    });
    const data = await res.json(); setLoading(false);
    if (!res.ok) { setError(data.error || 'Verification failed'); return; }
    router.push('/dashboard');
  };

  const handleResend = async () => {
    setError(''); setMessage('');
    await fetch('/api/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password, currency }), headers: { 'Content-Type': 'application/json' } });
    setMessage('A new code has been sent to your email.');
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        {step === 'register' ? (
          <>
            <div className="auth-logo">
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <div className="auth-logo-icon">💰</div>
              </div>
              <h1 className="auth-title">Create your account</h1>
              <p className="auth-subtitle">Start tracking your finances today</p>
            </div>
            {error && <div className="form-error">{error}</div>}
            <form onSubmit={handleRegister}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input type="text" required className="form-input" value={name} onChange={e => setName(e.target.value)} placeholder="John Doe" />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" required className="form-input" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
              </div>
              <div className="form-group">
                <label className="form-label">Currency</label>
                <select className="form-input" value={currency} onChange={e => setCurrency(e.target.value)}>
                  <option value="USD">🇺🇸 USD ($)</option>
                  <option value="AED">🇦🇪 AED (AED)</option>
                  <option value="INR">🇮🇳 INR (₹)</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input type="password" required className="form-input" value={password} onChange={e => setPassword(e.target.value)} placeholder="Min. 6 characters" minLength={6} />
              </div>
              <div className="form-group">
                <label className="form-label">Confirm Password</label>
                <input type="password" required className="form-input" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Min. 6 characters" minLength={6} />
              </div>
              <button type="submit" disabled={loading} className="btn btn-teal btn-lg" style={{ marginTop: '8px' }}>
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
            </form>
            <div className="form-footer">
              Already have an account? <Link href="/login" className="form-link">Sign in</Link>
            </div>
          </>
        ) : (
          <>
            <div className="auth-logo">
              <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>📧</div>
              <h1 className="auth-title">Check your email</h1>
              <p className="auth-subtitle">We sent a 6-digit code to <strong>{email}</strong></p>
            </div>
            {error && <div className="form-error">{error}</div>}
            {message && <div className="form-success">{message}</div>}
            <form onSubmit={handleVerify}>
              <div className="form-group">
                <label className="form-label">Verification Code</label>
                <input
                  type="text" required autoFocus className="form-input"
                  value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456" maxLength={6}
                  style={{ letterSpacing: '0.5rem', fontSize: '1.4rem', textAlign: 'center', fontWeight: 700 }}
                />
              </div>
              <button type="submit" disabled={loading || otp.length !== 6} className="btn btn-teal btn-lg" style={{ marginTop: '8px' }}>
                {loading ? 'Verifying...' : '✓ Verify & Sign In'}
              </button>
            </form>
            <div className="form-footer">
              Didn't receive it?{' '}
              <button onClick={handleResend} style={{ background: 'none', border: 'none', color: 'var(--teal)', fontWeight: 600, cursor: 'pointer', fontSize: '0.87rem' }}>
                Resend Code
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
