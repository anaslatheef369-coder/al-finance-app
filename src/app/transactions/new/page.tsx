'use client';
import { useState, useRef, Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Sidebar from '@/components/Sidebar';

const EXPENSE_CATEGORIES = ['Food & Dining', 'Housing', 'Transportation', 'Utilities', 'Entertainment', 'Shopping', 'Healthcare', 'Other'];
const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investments', 'Business', 'Gifts', 'Other'];

function TransactionForm({ user }: { user: any }) {
  const searchParams = useSearchParams();
  const initType = searchParams.get('type') || 'EXPENSE';
  const [type, setType] = useState(initType);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(initType === 'INCOME' ? 'Salary' : 'Food & Dining');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const isIncome = type === 'INCOME';
  const categories = isIncome ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || isNaN(Number(amount))) { setError('Please enter a valid amount'); return; }
    setSaving(true); setError('');
    const fd = new FormData();
    fd.append('type', type); fd.append('amount', amount); fd.append('category', category);
    fd.append('date', date); if (description) fd.append('description', description);
    if (fileRef.current?.files?.[0]) fd.append('receipt', fileRef.current.files[0]);
    const res = await fetch('/api/transactions', { method: 'POST', body: fd });
    if (res.ok) router.push('/dashboard');
    else { const d = await res.json(); setError(d.error || 'Failed to save'); }
    setSaving(false);
  };

  return (
    <div style={{ maxWidth: '480px', margin: '0 auto' }}>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h2 style={{ fontWeight: 700, fontSize: '1.2rem' }}>New Transaction</h2>
          <Link href="/dashboard" className="btn btn-outline btn-sm">✕ Cancel</Link>
        </div>

        {/* Type toggle */}
        <div style={{ display: 'flex', background: 'var(--divider)', borderRadius: 'var(--radius-full)', padding: '4px', marginBottom: '20px' }}>
          {['EXPENSE', 'INCOME'].map(t => (
            <button
              key={t}
              type="button"
              onClick={() => { setType(t); setCategory(t === 'INCOME' ? 'Salary' : 'Food & Dining'); }}
              style={{
                flex: 1, padding: '8px', borderRadius: 'var(--radius-full)', border: 'none', cursor: 'pointer',
                fontWeight: 600, fontSize: '0.88rem',
                background: type === t ? (t === 'INCOME' ? 'var(--teal)' : 'var(--red)') : 'transparent',
                color: type === t ? '#fff' : 'var(--text-muted)',
                transition: 'all 0.15s',
              }}
            >
              {t === 'INCOME' ? '⬆ Cash In' : '⬇ Cash Out'}
            </button>
          ))}
        </div>

        {error && <div className="form-error">{error}</div>}

        <form onSubmit={handleSave}>
          {/* Amount hero input */}
          <div style={{ textAlign: 'center', margin: '0 0 24px' }}>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>Amount</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
              <span style={{ fontSize: '2rem', color: isIncome ? 'var(--teal)' : 'var(--red)', fontWeight: 700 }}>
                {user?.currency === 'AED' ? 'AED' : user?.currency === 'INR' ? '₹' : '$'}
              </span>
              <input
                type="number" step="0.01" min="0" required autoFocus value={amount}
                onChange={e => setAmount(e.target.value)}
                style={{
                  border: 'none', outline: 'none', fontSize: '2.5rem', fontWeight: 800,
                  width: '180px', textAlign: 'center', color: isIncome ? 'var(--teal)' : 'var(--red)',
                  background: 'transparent'
                }}
                placeholder="0"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Category</label>
            <select className="form-input" value={category} onChange={e => setCategory(e.target.value)}>
              {categories.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Date</label>
            <input type="date" required className="form-input" value={date} onChange={e => setDate(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Note (Optional)</label>
            <input type="text" className="form-input" value={description} onChange={e => setDescription(e.target.value)} placeholder="e.g. Dinner with friends" />
          </div>
          <div className="form-group">
            <label className="form-label">Receipt (Optional)</label>
            <input type="file" ref={fileRef} accept="image/*,.pdf" className="form-input" style={{ padding: '8px' }} />
          </div>

          <button
            type="submit"
            disabled={saving}
            className={`btn ${isIncome ? 'btn-teal' : 'btn-red'} btn-lg`}
            style={{ marginTop: '8px' }}
          >
            {saving ? 'Saving...' : `Save ${isIncome ? 'Income' : 'Expense'}`}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function NewTransaction() {
  const [user, setUser] = useState<any>(null);
  const router = useRouter();
  useEffect(() => {
    fetch('/api/auth/me').then(r => r.ok ? r.json().then(d => setUser(d.user)) : router.push('/login'));
  }, [router]);

  return (
    <div className="layout">
      <Sidebar user={user} />
      <div className="main">
        <Suspense fallback={<div className="empty-state"><div className="empty-state-icon">⏳</div><p>Loading...</p></div>}>
          {user && <TransactionForm user={user} />}
        </Suspense>
      </div>
    </div>
  );
}
