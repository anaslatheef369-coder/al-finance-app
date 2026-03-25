'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Link from 'next/link';

export default function TransactionsList() {
  const [user, setUser] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchData();
  }, [router]);
  
  // eslint-disable-next-line react-hooks/exhaustive-deps
  async function fetchData() {
    try {
      const userRes = await fetch('/api/auth/me');
      if (!userRes.ok) throw new Error('Not logged in');
      const userData = await userRes.json();
      setUser(userData.user);

      const txRes = await fetch('/api/transactions');
      const txData = await txRes.json();
      setTransactions(txData.transactions || []);
    } catch (e) {
      router.push('/login');
    } finally {
      setLoading(false);
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this transaction?')) return;
    const res = await fetch(`/api/transactions/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setTransactions(transactions.filter(t => t.id !== id));
    } else {
      alert('Failed to delete transaction.');
    }
  };

  if (loading) return <div className="container" style={{ marginTop: '100px', textAlign: 'center' }}>Loading...</div>;
  if (!user) return null;

  const getCurrencySymbol = (code: string) => {
    switch (code) {
      case 'AED': return 'AED ';;
      case 'INR': return '₹';
      default: return '$';
    }
  };
  const sym = getCurrencySymbol(user.currency);

  return (
    <>
      <Navbar user={user} />
      <div className="container animate-fade-in">
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 className="page-title">Transaction History</h1>
          <Link href="/transactions/new" className="btn btn-primary">+ Add Transaction</Link>
        </div>

        <div className="glass-card">
          {transactions.length > 0 ? (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                    <th style={{ padding: '12px 16px' }}>Date</th>
                    <th style={{ padding: '12px 16px' }}>Type</th>
                    <th style={{ padding: '12px 16px' }}>Category</th>
                    <th style={{ padding: '12px 16px' }}>Description</th>
                    <th style={{ padding: '12px 16px' }}>Amount</th>
                    <th style={{ padding: '12px 16px' }}>Receipt</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map(t => (
                    <tr key={t.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={{ padding: '16px' }}>{new Date(t.date).toLocaleDateString()}</td>
                      <td style={{ padding: '16px' }}>
                        <span style={{ 
                          padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 600,
                          background: t.type === 'INCOME' ? 'var(--success-bg)' : 'var(--error-bg)',
                          color: t.type === 'INCOME' ? 'var(--success)' : 'var(--error)'
                        }}>{t.type}</span>
                      </td>
                      <td style={{ padding: '16px' }}>{t.category}</td>
                      <td style={{ padding: '16px' }} className="text-muted">{t.description || '-'}</td>
                      <td style={{ padding: '16px', fontWeight: 600, color: t.type === 'INCOME' ? 'var(--success)' : 'var(--text-primary)' }}>
                        {sym}{t.amount.toLocaleString()}
                      </td>
                      <td style={{ padding: '16px' }}>
                        {t.receiptUrl ? (
                          <a href={t.receiptUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--accent-primary)' }}>View</a>
                        ) : '-'}
                      </td>
                      <td style={{ padding: '16px', textAlign: 'right' }}>
                        <Link href={`/transactions/${t.id}/edit`} className="btn-icon-only" style={{ borderRadius: '6px', marginRight: '8px' }}>✏️</Link>
                        <button onClick={() => handleDelete(t.id)} className="btn-icon-only" style={{ borderRadius: '6px' }}>🗑️</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 0' }}>
              <p className="text-muted" style={{ marginBottom: '16px' }}>You have no transactions yet.</p>
              <Link href="/transactions/new" className="btn btn-primary">Create Your First Transaction</Link>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
