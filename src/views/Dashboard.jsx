import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { api } from '../utils/api';
import { 
  ArrowUpRight, 
  ArrowDownLeft, 
  Wallet, 
  CheckCircle,
  AlertTriangle,
  CreditCard,
  Check
} from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const { formatCurrency } = useCurrency();
  const [summary, setSummary] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Settlement modal state
  const [settleModalOpen, setSettleModalOpen] = useState(false);
  const [selectedDebt, setSelectedDebt] = useState(null);
  const [settleAmount, setSettleAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [settleError, setSettleError] = useState('');
  const [settling, setSettling] = useState(false);

  // Razorpay Mock Simulation State
  const [showRzpMockModal, setShowRzpMockModal] = useState(false);
  const [activeRzpOrder, setActiveRzpOrder] = useState(null);

  const fetchDashboardData = async () => {
    try {
      const summaryData = await api.get('/debts/summary');
      setSummary(summaryData);
      
      const historyData = await api.get('/debts/history');
      setHistory(historyData.slice(0, 10)); // Show top 10 recent activities
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const openSettleModal = (debt) => {
    setSelectedDebt(debt);
    setSettleAmount(debt.amount);
    setPaymentMethod('cash');
    setSettleError('');
    setSettleModalOpen(true);
  };

  // Helper to load Razorpay Checkout script dynamically
  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        return resolve(true);
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleSettleSubmit = async (e) => {
    e.preventDefault();
    if (!settleAmount || Number(settleAmount) <= 0) {
      return setSettleError('Please enter a valid amount');
    }

    setSettleError('');
    setSettling(true);

    try {
      if (paymentMethod === 'cash') {
        // Record manual cash settlement (starts as pending, requires payee to confirm)
        await api.post('/settlements', {
          groupId: selectedDebt.groupId,
          payeeId: selectedDebt.toUserId,
          amount: Number(settleAmount),
          currency: selectedDebt.currency
        });
        setSettleModalOpen(false);
        await fetchDashboardData();
      } else {
        // Razorpay Payment Flow
        const orderData = await api.post('/settlements/razorpay/create-order', {
          groupId: selectedDebt.groupId,
          payeeId: selectedDebt.toUserId,
          amount: Number(settleAmount),
          currency: selectedDebt.currency
        });

        if (orderData.isMock) {
          // Open Sandbox Simulator modal
          setActiveRzpOrder(orderData);
          setSettleModalOpen(false);
          setShowRzpMockModal(true);
        } else {
          // Open real Razorpay Checkout
          const isLoaded = await loadRazorpayScript();
          if (!isLoaded) {
            throw new Error('Razorpay SDK failed to load. Please check your internet connection.');
          }

          const options = {
            key: orderData.keyId,
            amount: orderData.amount,
            currency: orderData.currency,
            name: 'Splitwise++',
            description: 'Settle Debt balance',
            order_id: orderData.orderId,
            handler: async function (response) {
              setSettling(true);
              try {
                await api.post('/settlements/razorpay/verify', {
                  settlementId: orderData.settlementId,
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                  isMock: false
                });
                setSettleModalOpen(false);
                await fetchDashboardData();
              } catch (err) {
                alert(err.message || 'Payment verification failed');
              } finally {
                setSettling(false);
              }
            },
            prefill: {
              name: user.name,
              email: user.email
            },
            theme: {
              color: '#6366f1'
            }
          };

          const rzp = new window.Razorpay(options);
          rzp.open();
        }
      }
    } catch (err) {
      setSettleError(err.message || 'Settlement initialization failed');
    } finally {
      setSettling(false);
    }
  };

  // Confirm Razorpay Simulation success
  const handleRzpSimulationSuccess = async () => {
    if (!activeRzpOrder) return;
    setSettling(true);
    try {
      await api.post('/settlements/razorpay/verify', {
        settlementId: activeRzpOrder.settlementId,
        razorpayOrderId: activeRzpOrder.orderId,
        razorpayPaymentId: `pay_mock_${Date.now()}`,
        razorpaySignature: `sig_mock_${Date.now()}`,
        isMock: true
      });
      setShowRzpMockModal(false);
      setActiveRzpOrder(null);
      await fetchDashboardData();
    } catch (err) {
      alert(err.message || 'Simulation confirmation failed');
    } finally {
      setSettling(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-center" style={{ height: '80vh' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Loading dashboard analytics...</p>
      </div>
    );
  }

  const netBal = summary ? summary.netBalance : 0;
  const isNetPositive = netBal >= 0;

  return (
    <div className="main-content">
      <div className="top-bar">
        <h1 className="top-bar-title">Financial Dashboard</h1>
        <div className="top-bar-actions">
          <div className="user-profile-badge">
            <img src={user.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'} alt={user.name} />
            <span>{user.name}</span>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="dashboard-grid">
        <div className="stat-widget glass-panel">
          <div className="stat-icon blue">
            <Wallet size={24} />
          </div>
          <div>
            <div className="stat-label">Net Balance</div>
            <div className={`stat-value ${isNetPositive ? 'text-success' : 'text-danger'}`}>
              {formatCurrency(netBal, user.preferredCurrency)}
            </div>
          </div>
        </div>

        <div className="stat-widget glass-panel">
          <div className="stat-icon green">
            <ArrowUpRight size={24} />
          </div>
          <div>
            <div className="stat-label">Total You Owe</div>
            <div className="stat-value text-danger">
              {formatCurrency(summary ? summary.totalYouOwe : 0, user.preferredCurrency)}
            </div>
          </div>
        </div>

        <div className="stat-widget glass-panel">
          <div className="stat-icon red">
            <ArrowDownLeft size={24} />
          </div>
          <div>
            <div className="stat-label">Total Owed to You</div>
            <div className="stat-value text-success">
              {formatCurrency(summary ? summary.totalOwedToYou : 0, user.preferredCurrency)}
            </div>
          </div>
        </div>
      </div>

      <div className="section-container">
        <div className="grid-2col">
          {/* Active debts & credits list */}
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <h2 className="mb-2" style={{ fontSize: '1.2rem', fontWeight: 600 }}>Active Balances</h2>
            
            <div className="mb-3">
              <h3 className="mb-1" style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Who You Owe</h3>
              {summary && summary.activeDebts.length === 0 ? (
                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>You do not owe anyone money!</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {summary && summary.activeDebts.map((debt, index) => (
                    <div key={index} className="activity-item">
                      <div className="activity-details">
                        <div className="activity-icon-wrap" style={{ color: 'var(--danger-color)' }}>
                          <ArrowUpRight size={18} />
                        </div>
                        <div>
                          <p style={{ fontSize: '0.95rem', fontWeight: 500 }}>
                            Owe <strong>{debt.toUserName}</strong>
                          </p>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>in group "{debt.groupName}"</span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <span className="text-danger" style={{ fontWeight: 700 }}>
                          {formatCurrency(debt.amount, debt.currency)}
                        </span>
                        <button className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }} onClick={() => openSettleModal(debt)}>
                          Settle Up
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="mb-1" style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Who Owes You</h3>
              {summary && summary.activeCredits.length === 0 ? (
                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>No one owes you money right now.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {summary && summary.activeCredits.map((credit, index) => (
                    <div key={index} className="activity-item">
                      <div className="activity-details">
                        <div className="activity-icon-wrap" style={{ color: 'var(--success-color)' }}>
                          <ArrowDownLeft size={18} />
                        </div>
                        <div>
                          <p style={{ fontSize: '0.95rem', fontWeight: 500 }}>
                            <strong>{credit.fromUserName}</strong> owes you
                          </p>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>in group "{credit.groupName}"</span>
                        </div>
                      </div>
                      <div>
                        <span className="text-success" style={{ fontWeight: 700 }}>
                          {formatCurrency(credit.amount, credit.currency)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Activity Feed */}
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <h2 className="mb-2" style={{ fontSize: '1.2rem', fontWeight: 600 }}>Recent Settlements</h2>
            {history.length === 0 ? (
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>No recent settlements recorded.</p>
            ) : (
              <div className="activity-list">
                {history.map((item) => {
                  const isPayer = item.payer._id.toString() === user._id.toString();
                  const counterparty = isPayer ? item.payee.name : item.payer.name;
                  return (
                    <div key={item._id} className="activity-item">
                      <div className="activity-details">
                        <div className="activity-icon-wrap" style={{ color: 'var(--success-color)' }}>
                          <CheckCircle size={18} />
                        </div>
                        <div>
                          <p style={{ fontSize: '0.9rem', fontWeight: 500 }}>
                            {isPayer ? `You paid ${counterparty}` : `${counterparty} paid you`}
                          </p>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            Group "{item.group.name}" • {item.paymentMethod === 'razorpay' ? 'Razorpay' : 'Cash'}
                          </span>
                        </div>
                      </div>
                      <div style={{ textSelf: 'center', fontWeight: 600, fontSize: '0.95rem' }}>
                        {formatCurrency(item.amount, item.currency)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Settle Up Modal */}
      {settleModalOpen && selectedDebt && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel">
            <h2 className="modal-title">Settle Up Balances</h2>
            {settleError && (
              <div className="badge badge-danger mb-2" style={{ width: '100%', padding: '0.75rem' }}>
                {settleError}
              </div>
            )}

            <form onSubmit={handleSettleSubmit}>
              <div className="mb-2">
                <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                  Paying to: <strong>{selectedDebt.toUserName}</strong>
                </p>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                  Group: {selectedDebt.groupName}
                </p>
              </div>

              <div className="mb-2">
                <label>Amount to Settle ({selectedDebt.currency})</label>
                <input 
                  type="number" 
                  step="0.01" 
                  value={settleAmount}
                  onChange={(e) => setSettleAmount(e.target.value)}
                  max={selectedDebt.amount}
                  required
                />
              </div>

              <div className="mb-3">
                <label>Settlement Method</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <button 
                    type="button" 
                    className={`btn ${paymentMethod === 'cash' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setPaymentMethod('cash')}
                    style={{ fontSize: '0.9rem', padding: '0.5rem' }}
                  >
                    Cash Settlement
                  </button>
                  <button 
                    type="button" 
                    className={`btn ${paymentMethod === 'razorpay' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setPaymentMethod('razorpay')}
                    style={{ fontSize: '0.9rem', padding: '0.5rem' }}
                  >
                    Razorpay Checkout
                  </button>
                </div>
              </div>

              {paymentMethod === 'razorpay' && (
                <div className="glass-card mb-3" style={{ padding: '1rem', borderLeft: '3px solid var(--accent-light)' }}>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <CreditCard size={16} /> 
                    Secure online transaction using Razorpay PG integration.
                  </p>
                </div>
              )}

              {paymentMethod === 'cash' && (
                <p style={{ fontSize: '0.85rem', color: 'var(--warning-color)', display: 'flex', alignItems: 'start', gap: '0.5rem', marginBottom: '1.5rem' }}>
                  <AlertTriangle size={24} style={{ flexShrink: 0 }} /> 
                  Recording cash requires the recipient ({selectedDebt.toUserName}) to confirm receipt on their dashboard before balances adjust.
                </p>
              )}

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setSettleModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={settling}>
                  {settling ? 'Initializing...' : `Confirm & Pay`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Razorpay Mock Sandbox Modal */}
      {showRzpMockModal && activeRzpOrder && (
        <div className="modal-overlay" style={{ zIndex: 110 }}>
          <div className="modal-content glass-panel" style={{ maxWidth: '400px', padding: '0', border: '1px solid #11b981', overflow: 'hidden' }}>
            {/* Razorpay branded header */}
            <div style={{ background: '#0e1b2f', padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
              <div>
                <p style={{ color: '#11b981', fontWeight: 800, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Razorpay Sandbox</p>
                <h3 style={{ color: '#fff', fontSize: '1.1rem', fontWeight: 700, marginTop: '0.1rem' }}>Splitwise++</h3>
              </div>
              <div style={{ background: '#11b981', color: '#0e1b2f', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.65rem', fontWeight: 800 }}>TEST</div>
            </div>

            <div style={{ padding: '1.5rem' }}>
              <div className="flex-between mb-2">
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Order ID:</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>{activeRzpOrder.orderId}</span>
              </div>
              
              <div className="flex-between mb-3" style={{ borderBottom: '1px dashed var(--border-glass)', paddingBottom: '1rem' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Amount:</span>
                <span style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--success-color)' }}>
                  {formatCurrency(activeRzpOrder.amount / 100, activeRzpOrder.currency)}
                </span>
              </div>

              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1.5rem', display: 'flex', gap: '0.5rem', alignItems: 'start' }}>
                <Check size={16} className="text-success" style={{ flexShrink: 0 }} />
                This is a simulated Razorpay Sandbox environment. Click authorize to complete mock order.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => {
                    setShowRzpMockModal(false);
                    setActiveRzpOrder(null);
                  }}
                  disabled={settling}
                >
                  Cancel
                </button>
                <button 
                  type="button" 
                  className="btn btn-success" 
                  onClick={handleRzpSimulationSuccess}
                  disabled={settling}
                >
                  {settling ? 'Settling...' : 'Success'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
