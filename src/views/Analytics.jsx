import React, { useState, useEffect } from 'react';
import { api } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { 
  TrendingUp, 
  Plus, 
  Lightbulb, 
  Award,
  Wallet,
  Grid
} from 'lucide-react';

export default function Analytics() {
  const { user } = useAuth();
  const { formatCurrency } = useCurrency();
  const [spending, setSpending] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [savingsScore, setSavingsScore] = useState(null);
  const [loading, setLoading] = useState(true);

  // Set budget Modal state
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [budCat, setBudCat] = useState('Food');
  const [budLimit, setBudLimit] = useState('');
  const [budgetError, setBudgetError] = useState('');
  const [submittingBudget, setSubmittingBudget] = useState(false);

  const fetchAnalyticsData = async () => {
    try {
      const spendingData = await api.get('/analytics/spending-patterns');
      setSpending(spendingData || []);

      const budgetData = await api.get('/analytics/category-budgets');
      setBudgets(budgetData || []);

      const scoreData = await api.get('/analytics/savings-score');
      setSavingsScore(scoreData);
    } catch (err) {
      console.error('Error loading analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalyticsData();
  }, []);

  const handleBudgetSubmit = async (e) => {
    e.preventDefault();
    if (!budLimit || Number(budLimit) <= 0) {
      return setBudgetError('Please enter a valid limit');
    }

    setBudgetError('');
    setSubmittingBudget(true);

    try {
      await api.post('/analytics/category-budgets', {
        category: budCat,
        limit: Number(budLimit)
      });
      setBudgetModalOpen(false);
      setBudLimit('');
      await fetchAnalyticsData();
    } catch (err) {
      setBudgetError(err.message || 'Failed to update budget limit');
    } finally {
      setSubmittingBudget(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-center" style={{ height: '80vh' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Loading analytical insights...</p>
      </div>
    );
  }

  // Calculate SVG Donut values for spending category chart
  const totalSpendSum = spending.reduce((sum, item) => sum + item.amount, 0);
  let accumulatedAngle = 0;
  
  const categoryColors = {
    Food: '#f59e0b',
    Rent: '#6366f1',
    Travel: '#10b981',
    Entertainment: '#ec4899',
    Other: '#9ca3af'
  };

  return (
    <div className="main-content">
      <div className="top-bar">
        <h1 className="top-bar-title">Spend Analytics & Budgets</h1>
        <div className="top-bar-actions">
          <button className="btn btn-primary" onClick={() => setBudgetModalOpen(true)}>
            <Plus size={16} />
            <span>Configure Budget</span>
          </button>
        </div>
      </div>

      <div className="section-container" style={{ paddingTop: '2.5rem' }}>
        <div className="grid-2col">
          {/* Column 1: Spending breakdown and budgets */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Spending Chart Card */}
            <div className="glass-panel" style={{ padding: '2rem' }}>
              <h2 className="mb-2" style={{ fontSize: '1.2rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <TrendingUp size={20} className="text-success" />
                <span>Monthly Category Spend</span>
              </h2>

              {spending.length === 0 ? (
                <p className="text-center" style={{ padding: '3rem', color: 'var(--text-muted)' }}>
                  No spending recorded this month. Add shared expenses to populate charts.
                </p>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '2rem', alignItems: 'center', marginTop: '1.5rem' }}>
                  {/* SVG Donut Chart */}
                  <div className="flex-center" style={{ position: 'relative' }}>
                    <svg width="180" height="180" viewBox="0 0 42 42">
                      <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="var(--bg-tertiary)" strokeWidth="4" />
                      
                      {spending.map((item, idx) => {
                        const percent = (item.amount / totalSpendSum) * 100;
                        const dashArray = `${percent} ${100 - percent}`;
                        const offset = 100 - accumulatedAngle + 25; // start from top (12 o'clock)
                        accumulatedAngle += percent;
                        
                        return (
                          <circle 
                            key={idx}
                            cx="21" 
                            cy="21" 
                            r="15.915" 
                            fill="transparent" 
                            stroke={categoryColors[item.category] || '#a855f7'} 
                            strokeWidth="4" 
                            strokeDasharray={dashArray} 
                            strokeDashoffset={offset}
                          />
                        );
                      })}
                    </svg>
                    
                    <div style={{ position: 'absolute', textAlign: 'center' }}>
                      <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>Total Spent</span>
                      <p style={{ fontSize: '1.2rem', fontWeight: 800 }}>{formatCurrency(totalSpendSum, user.preferredCurrency)}</p>
                    </div>
                  </div>

                  {/* Legend list */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {spending.map((item, idx) => {
                      const color = categoryColors[item.category] || '#a855f7';
                      const pct = Math.round((item.amount / totalSpendSum) * 100);
                      return (
                        <div key={idx} className="flex-between" style={{ fontSize: '0.9rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: color }} />
                            <span>{item.category}</span>
                          </div>
                          <strong>{pct}% ({formatCurrency(item.amount, user.preferredCurrency)})</strong>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Budgets Tracker Card */}
            <div className="glass-panel" style={{ padding: '2rem' }}>
              <h2 className="mb-2" style={{ fontSize: '1.2rem', fontWeight: 600 }}>Active Budgets</h2>
              {budgets.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  No budget thresholds set. Click "Configure Budget" above to set spending limits.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  {budgets.map((b) => {
                    const pct = Math.min(100, Math.round((b.spent / b.limit) * 100));
                    const fillBarColor = b.isOver ? 'var(--danger-color)' : pct > 80 ? 'var(--warning-color)' : 'var(--accent-light)';
                    const fillGlow = b.isOver ? 'var(--danger-glow)' : pct > 80 ? 'var(--warning-glow)' : 'rgba(99, 102, 241, 0.15)';
                    
                    return (
                      <div key={b._id} className="budget-progress-container">
                        <div className="flex-between mb-1" style={{ fontSize: '0.95rem' }}>
                          <strong>{b.category} Budget</strong>
                          <span className={b.isOver ? 'text-danger' : 'text-success'} style={{ fontWeight: 600 }}>
                            {pct}% spent
                          </span>
                        </div>

                        <div className="budget-progress-bar-bg">
                          <div 
                            className="budget-progress-bar-fill" 
                            style={{ 
                              width: `${pct}%`, 
                              background: fillBarColor,
                              boxShadow: `0 0 10px ${fillBarColor}`
                            }} 
                          />
                        </div>

                        <div className="budget-details-text">
                          <span>Spent: {formatCurrency(b.spent, user.preferredCurrency)}</span>
                          <span>Limit: {formatCurrency(b.limit, user.preferredCurrency)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Column 2: Savings Score and advice cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Savings score Gauge */}
            <div className="glass-panel gauge-container">
              <h2 className="mb-2 text-center" style={{ fontSize: '1.2rem', fontWeight: 600 }}>Savings Wellness</h2>
              
              <div className="gauge-circle mt-1 mb-2">
                <span className="gauge-score">{savingsScore ? savingsScore.score : 0}</span>
                <span className="gauge-label">Score</span>
              </div>

              <div className="badge badge-info" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>
                {savingsScore && savingsScore.score >= 80 ? 'Excellent Saver' : savingsScore && savingsScore.score >= 60 ? 'On Track' : 'High Expenses'}
              </div>
            </div>

            {/* Actionable Insights */}
            <div className="glass-panel" style={{ padding: '2rem' }}>
              <h2 className="mb-2" style={{ fontSize: '1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Lightbulb size={18} className="text-warning" />
                <span>AI Financial Coach</span>
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
                {savingsScore && savingsScore.advices.map((advice, index) => (
                  <div key={index} className="glass-card" style={{ padding: '1rem', display: 'flex', gap: '0.75rem' }}>
                    <Award className="text-success" size={20} style={{ flexShrink: 0 }} />
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                      {advice}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Configure Budget Modal */}
      {budgetModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel">
            <h2 className="modal-title">Configure Category Budget</h2>
            {budgetError && (
              <div className="badge badge-danger mb-2" style={{ width: '100%', padding: '0.75rem' }}>
                {budgetError}
              </div>
            )}

            <form onSubmit={handleBudgetSubmit}>
              <div className="mb-2">
                <label htmlFor="budgetCategory">Target Category</label>
                <select id="budgetCategory" value={budCat} onChange={(e) => setBudCat(e.target.value)}>
                  <option value="Food">Food / Groceries</option>
                  <option value="Rent">Rent / Room utility</option>
                  <option value="Travel">Travel / Transit</option>
                  <option value="Entertainment">Entertainment</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="mb-3">
                <label htmlFor="budgetLimit">Limit ({user.preferredCurrency})</label>
                <input 
                  type="number" 
                  id="budgetLimit"
                  placeholder="e.g. 500" 
                  value={budLimit}
                  onChange={(e) => setBudLimit(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setBudgetModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submittingBudget}>
                  {submittingBudget ? 'Updating...' : 'Set Limit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
