'use client';
import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Sidebar from '@/components/Sidebar';

const EXPENSE_CATEGORIES = ['Food & Dining', 'Housing', 'Transportation', 'Utilities', 'Entertainment', 'Shopping', 'Healthcare', 'Other'];
const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investments', 'Business', 'Gifts', 'Other'];

export default function EditTransaction({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [user, setUser] = useState<any>(null);
  const [type, setType] = useState('EXPENSE');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  useEffect(() => {
    async function init() {
      const uRes = await fetch('/api/auth/me');
      if (!uRes.ok) return router.push('/login');
      const uData = await uRes.json();
      setUser(uData.user);
      const txRes = await fetch('/api/transactions');
      const txData = await txRes.json();
      const tx = txData.transactions?.find((t: any) => t.id === id);
      if (tx) {
        setType(tx.type); setAmount(tx.amount.toString()); setCategory(tx.category);
        setDate(new Date(tx.date).toISOString().split('T')[0]);
        setDescription(tx.description || '');
      }
      setLoading(false);
    }
    init();
  }, [id, router]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setError('');
    const res = await fetch(`/api/transactions/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, amount, category, date, description }),
    });
    if (res.ok) router.push('/dashboard');
    else { const d = await res.json(); setError(d.error || 'Update failed'); }
    setSaving(false);
  };

  const isIncome = type === 'INCOME';
  const categories = isIncome ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  if (loading || !user) return (
    <div className="layout">
      <Sidebar user={user} />
      <div className="main"><div className="empty-state"><div className="empty-state-icon">⏳</div><p>Loading...</p></div></div>
    </div>
  );

  return (
    <div className="layout">
      <Sidebar user={user} />
      <div className="main">
        <div style={{ maxWidth: '480px', margin: '0 auto' }}>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 style={{ fontWeight: 700, fontSize: '1.2rem' }}>Edit Transaction</h2>
              <Link href="/dashboard" className="btn btn-outline btn-sm">✕ Cancel</Link>
            </div>

            <div style={{ display: 'flex', background: 'var(--divider)', borderRadius: 'var(--radius-full)', padding: '4px', marginBottom: '20px' }}>
              {['EXPENSE', 'INCOME'].map(t => (
                <button key={t} type="button" onClick={() => { setType(t); setCategory(t === 'INCOME' ? 'Salary' : 'Food & Dining'); }}
                  style={{ flex: 1, padding: '8px', borderRadius: 'var(--radius-full)', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '0.88rem', background: type === t ? (t === 'INCOME' ? 'var(--teal)' : 'var(--red)') : 'transparent', color: type === t ? '#fff' : 'var(--text-muted)', transition: 'all 0.15s' }}>
                  {t === 'INCOME' ? '⬆ Cash In' : '⬇ Cash Out'}
                </button>
              ))}
            </div>

            {error && <div className="form-error">{error}</div>}

            <form onSubmit={handleSave}>
              <div style={{ textAlign: 'center', margin: '0 0 24px' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>Amount</div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                  <span style={{ fontSize: '2rem', color: isIncome ? 'var(--teal)' : 'var(--red)', fontWeight: 700 }}>
                    {user?.currency === 'AED' ? 'د.إ' : user?.currency === 'INR' ? '₹' : '$'}
                  </span>
                  <input type="number" step="0.01" min="0" required autoFocus value={amount} onChange={e => setAmount(e.target.value)}
                    style={{ border: 'none', outline: 'none', fontSize: '2.5rem', fontWeight: 800, width: '180px', textAlign: 'center', color: isIncome ? 'var(--teal)' : 'var(--red)', background: 'transparent' }}
                    placeholder="0" />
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
                <input type="text" className="form-input" value={description} onChange={e => setDescription(e.target.value)} />
              </div>
              <button type="submit" disabled={saving} className={`btn ${isIncome ? 'btn-teal' : 'btn-red'} btn-lg`} style={{ marginTop: '8px' }}>
                {saving ? 'Saving...' : 'Update Transaction'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
