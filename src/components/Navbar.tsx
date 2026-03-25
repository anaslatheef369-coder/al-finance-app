'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function Navbar({ user }: { user: any }) {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  return (
    <nav style={{ padding: '20px 0', borderBottom: '1px solid var(--border)', marginBottom: '40px', background: 'var(--bg-glass)', backdropFilter: 'blur(10px)', position: 'sticky', top: 0, zIndex: 100 }}>
      <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Link href="/dashboard" className="text-gradient" style={{ fontSize: '1.5rem', fontWeight: 700 }}>
          WealthSync
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          {user && <span className="text-muted">Hello, {user.name || user.email.split('@')[0]}</span>}
          <Link href="/transactions" style={{ fontSize: '0.95rem', fontWeight: 500 }}>Transactions</Link>
          <button onClick={handleLogout} className="btn-icon-only" style={{ borderRadius: '8px', cursor: 'pointer', padding: '6px 12px', fontSize: '0.9rem' }}>
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}
