'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Sidebar from '@/components/Sidebar';
import { Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';

ChartJS.register(ArcElement, Tooltip, Legend);

const CATEGORY_COLORS: Record<string, string> = {
  'Food & Dining': '#FF9800',
  'Housing': '#9C27B0',
  'Transportation': '#2196F3',
  'Utilities': '#00BCD4',
  'Entertainment': '#E91E63',
  'Shopping': '#4CAF50',
  'Healthcare': '#F44336',
  'Salary': '#00BCD4',
  'Freelance': '#4CAF50',
  'Investments': '#9C27B0',
  'Business': '#FF9800',
  'Gifts': '#E91E63',
  'Other': '#9E9E9E',
};

const TX_ICONS: Record<string, string> = {
  'Food & Dining': '🍽️',
  'Housing': '🏠',
  'Transportation': '🚗',
  'Utilities': '⚡',
  'Entertainment': '🎬',
  'Shopping': '🛍️',
  'Healthcare': '🏥',
  'Salary': '💼',
  'Freelance': '💻',
  'Investments': '📈',
  'Business': '🏢',
  'Gifts': '🎁',
  'Other': '💰',
};

const FILTERS = ['All', 'Today', 'This Month'];

export default function Dashboard() {
  const [user, setUser] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const router = useRouter();

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    try {
      const [uRes, txRes] = await Promise.all([
        fetch('/api/auth/me'),
        fetch('/api/transactions'),
      ]);
      if (!uRes.ok) { router.push('/login'); return; }
      const { user } = await uRes.json();
      const { transactions } = await txRes.json();
      setUser(user);
      setTransactions(transactions || []);
    } catch { router.push('/login'); }
    finally { setLoading(false); }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this transaction?')) return;
    const res = await fetch(`/api/transactions/${id}`, { method: 'DELETE' });
    if (res.ok) setTransactions(t => t.filter(x => x.id !== id));
  };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
      <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
        <div style={{ fontSize: '2rem', marginBottom: '8px' }}>💰</div>
        <p>Loading your finances...</p>
      </div>
    </div>
  );

  if (!user) return null;

  // Currency
  const sym = user.currency === 'AED' ? 'د.إ ' : user.currency === 'INR' ? '₹' : '$';
  const fmt = (n: number) => `${sym}${n.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

  // Filter transactions
  const now = new Date();
  const filtered = transactions.filter(t => {
    if (filter === 'Today') return new Date(t.date).toDateString() === now.toDateString();
    if (filter === 'This Month') {
      const d = new Date(t.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }
    return true;
  });

  const income = filtered.filter(t => t.type === 'INCOME').reduce((s, t) => s + t.amount, 0);
  const expenses = filtered.filter(t => t.type === 'EXPENSE').reduce((s, t) => s + t.amount, 0);
  const balance = income - expenses;

  // Expense breakdown by category
  const expenseByCategory: Record<string, number> = {};
  filtered.filter(t => t.type === 'EXPENSE').forEach(t => {
    expenseByCategory[t.category] = (expenseByCategory[t.category] || 0) + t.amount;
  });
  const cats = Object.entries(expenseByCategory).sort((a, b) => b[1] - a[1]).slice(0, 5);

  const donutData = cats.length > 0 ? {
    labels: cats.map(([c]) => c),
    datasets: [{
      data: cats.map(([, v]) => v),
      backgroundColor: cats.map(([c]) => CATEGORY_COLORS[c] || '#9E9E9E'),
      borderWidth: 0,
      hoverOffset: 6,
    }]
  } : null;

  const donutOpts = {
    cutout: '72%',
    plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx: any) => ` ${sym}${ctx.raw.toLocaleString()}` } } },
  };

  // Recent transactions (top 8)
  const recent = filtered.slice(0, 8);

  return (
    <div className="layout">
      <Sidebar user={user} />
      <div className="main">
        {/* Balance Hero */}
        <div className="balance-hero">
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div className="balance-label">{filter === 'All' ? 'Total Balance' : `Balance · ${filter}`}</div>
            <div className="balance-amount">{fmt(balance)}</div>
            <div className="balance-sub">{balance >= 0 ? '✅ Looking great!' : '⚠️ Spending exceeds income'}</div>
          </div>
          <div className="balance-stats">
            <div className="balance-stat">
              <div className="balance-stat-icon">⬆️</div>
              <div className="balance-stat-value">{fmt(income)}</div>
              <div className="balance-stat-label">Income</div>
            </div>
            <div style={{ width: '1px', background: 'rgba(255,255,255,0.2)', alignSelf: 'stretch' }} />
            <div className="balance-stat">
              <div className="balance-stat-icon">⬇️</div>
              <div className="balance-stat-value">{fmt(expenses)}</div>
              <div className="balance-stat-label">Expenses</div>
            </div>
          </div>
        </div>

        {/* Filter chips */}
        <div className="filter-bar">
          {FILTERS.map(f => (
            <button key={f} className={`filter-chip ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>{f}</button>
          ))}
        </div>

        {/* Action buttons */}
        <div className="action-row">
          <Link href="/transactions/new?type=INCOME" className="btn btn-teal" style={{ flex: 1, padding: '11px' }}>
            + Cash In
          </Link>
          <Link href="/transactions/new?type=EXPENSE" className="btn btn-red" style={{ flex: 1, padding: '11px' }}>
            − Cash Out
          </Link>
        </div>

        {/* Chart + Transactions */}
        <div className="dashboard-grid">
          {/* Donut chart */}
          <div className="card">
            <div className="chart-card-title">
              <span>Expense Breakdown</span>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 400 }}>{filter}</span>
            </div>
            {donutData ? (
              <>
                <div style={{ position: 'relative', maxWidth: '200px', margin: '0 auto' }}>
                  <Doughnut data={donutData} options={donutOpts as any} />
                  <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)' }}>{fmt(expenses)}</div>
                  </div>
                </div>
                <div className="chart-legend">
                  {cats.map(([cat, val]) => (
                    <div key={cat} className="legend-item">
                      <span>
                        <span className="legend-dot" style={{ background: CATEGORY_COLORS[cat] || '#9E9E9E' }} />
                        {cat}
                      </span>
                      <span style={{ fontWeight: 600 }}>{fmt(val)}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="empty-state">
                <div className="empty-state-icon">📊</div>
                <div className="empty-state-text">No expense data yet</div>
              </div>
            )}
          </div>

          {/* Recent Transactions */}
          <div className="card">
            <div className="section-title">
              <span>Recent Transactions</span>
              <Link href="/transactions" className="section-link">View all →</Link>
            </div>
            {recent.length > 0 ? (
              <div className="tx-list">
                {recent.map(t => (
                  <div key={t.id} className="tx-item">
                    <div className="tx-icon" style={{ background: t.type === 'INCOME' ? 'var(--teal-light)' : '#FFF3E0' }}>
                      {TX_ICONS[t.category] || '💰'}
                    </div>
                    <div className="tx-info">
                      <div className="tx-name">{t.category}</div>
                      <div className="tx-meta">
                        <span className="tx-date">{new Date(t.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                        <span className={`tx-tag ${t.type === 'INCOME' ? 'income' : 'expense'}`}>
                          {t.type === 'INCOME' ? 'In' : 'Out'}
                        </span>
                        {t.description && <span className="tx-date">· {t.description}</span>}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div className={`tx-amount ${t.type === 'INCOME' ? 'income' : 'expense'}`}>
                        {t.type === 'INCOME' ? '+' : '−'}{fmt(t.amount)}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <Link href={`/transactions/${t.id}/edit`} className="btn-icon-only" style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>✎</Link>
                        <button onClick={() => handleDelete(t.id)} className="btn-icon-only" style={{ fontSize: '0.85rem' }}>🗑</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-state-icon">📝</div>
                <div className="empty-state-text">No transactions yet for this period.<br />Add your first one!</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
