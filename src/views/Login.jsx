import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Wallet } from 'lucide-react';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      return setError('Please enter all fields');
    }
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Failed to login');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (quickEmail) => {
    setError('');
    setLoading(true);
    try {
      await login(quickEmail, 'password123');
      navigate('/');
    } catch (err) {
      setError(err.message || 'Failed to login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card glass-panel">
        <div className="auth-header">
          <div className="auth-logo">
            <Wallet size={36} className="text-success" />
            <span>Splitwise++</span>
          </div>
          <p className="auth-subtitle">Settle balances and split expenses seamlessly</p>
        </div>

        {error && (
          <div className="badge badge-danger mb-2" style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-2">
            <label htmlFor="email">Email Address</label>
            <input 
              type="email" 
              id="email" 
              placeholder="name@example.com" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="mb-3">
            <label htmlFor="password">Password</label>
            <input 
              type="password" 
              id="password" 
              placeholder="••••••••" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        <p className="text-center mt-2" style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          Don't have an account? <Link to="/register" style={{ color: 'var(--accent-light)', fontWeight: 600 }}>Create account</Link>
        </p>

        {/* Quick Seeding accounts for demo testing */}
        <div className="mt-3" style={{ borderTop: '1px dashed var(--border-glass)', paddingTop: '1.5rem' }}>
          <p className="text-center" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', marginBottom: '0.75rem' }}>
            Quick Demo Accounts
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
            <button className="btn btn-secondary" style={{ padding: '0.4rem', fontSize: '0.75rem' }} onClick={() => handleQuickLogin('alice@example.com')}>
              Alice (User)
            </button>
            <button className="btn btn-secondary" style={{ padding: '0.4rem', fontSize: '0.75rem' }} onClick={() => handleQuickLogin('bob@example.com')}>
              Bob (User)
            </button>
            <button className="btn btn-secondary" style={{ padding: '0.4rem', fontSize: '0.75rem' }} onClick={() => handleQuickLogin('david@example.com')}>
              David (Group Admin)
            </button>
            <button className="btn btn-secondary" style={{ padding: '0.4rem', fontSize: '0.75rem' }} onClick={() => handleQuickLogin('admin@example.com')}>
              Admin (Platform)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
