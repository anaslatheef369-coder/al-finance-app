import Link from 'next/link';

export default function Home() {
  return (
    <div className="container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '80vh', textAlign: 'center' }}>
      <div className="animate-fade-in">
        <h1 className="page-title text-gradient" style={{ fontSize: '4rem', marginBottom: '24px' }}>WealthSync</h1>
        <p className="text-muted" style={{ fontSize: '1.2rem', maxWidth: '600px', margin: '0 auto 40px auto' }}>
          Master your personal finances with a powerful, beautiful, and secure dashboard. Track income, expenses, and receipts effortlessly.
        </p>
        <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
          <Link href="/register" className="btn btn-primary">Get Started</Link>
          <Link href="/login" className="btn btn-secondary">Sign In</Link>
        </div>
      </div>
    </div>
  );
}
