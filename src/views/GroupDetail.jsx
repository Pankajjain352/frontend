import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { api } from '../utils/api';
import { 
  Plus, 
  Trash2, 
  Users, 
  DollarSign, 
  Upload, 
  Check, 
  CreditCard,
  AlertTriangle,
  Play,
  Paperclip
} from 'lucide-react';

export default function GroupDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { formatCurrency } = useCurrency();

  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [recurringBills, setRecurringBills] = useState([]);
  const [balances, setBalances] = useState([]);
  const [simplifiedDebts, setSimplifiedDebts] = useState([]);
  const [rawDebts, setRawDebts] = useState([]);
  const [activeTab, setActiveTab] = useState('expenses');
  const [loading, setLoading] = useState(true);

  // Modals
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [recurringModalOpen, setRecurringModalOpen] = useState(false);
  const [settleModalOpen, setSettleModalOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);

  // Razorpay Mock Simulation State
  const [showRzpMockModal, setShowRzpMockModal] = useState(false);
  const [activeRzpOrder, setActiveRzpOrder] = useState(null);

  // New Expense State
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCurrency, setExpCurrency] = useState('USD');
  const [expCategory, setExpCategory] = useState('Other');
  const [expPaidBy, setExpPaidBy] = useState('');
  const [expSplitType, setExpSplitType] = useState('equal');
  const [expSplits, setExpSplits] = useState([]); // [{ user, amount, percentage }]
  const [selectedFile, setSelectedFile] = useState(null);
  const [expenseError, setExpenseError] = useState('');
  const [submittingExpense, setSubmittingExpense] = useState(false);

  // New Recurring Template State
  const [recDesc, setRecDesc] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recCategory, setRecCategory] = useState('Rent');
  const [recFrequency, setRecFrequency] = useState('monthly');
  const [recurringError, setRecurringError] = useState('');
  const [submittingRecurring, setSubmittingRecurring] = useState(false);

  // Settlement Modal State
  const [selectedDebt, setSelectedDebt] = useState(null);
  const [settleAmount, setSettleAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [settleError, setSettleError] = useState('');
  const [settling, setSettling] = useState(false);

  // Invitation State
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');
  const [inviteError, setInviteError] = useState('');
  const [inviting, setInviting] = useState(false);

  // Selected Expense Detail
  const [activeExpenseDetailId, setActiveExpenseDetailId] = useState(null);

  const fetchGroupDetails = async () => {
    try {
      const data = await api.get(`/groups/${id}`);
      setGroup(data.group);
      setBalances(data.balances);
      setSimplifiedDebts(data.simplifiedDebts);
      setRawDebts(data.rawDebts);
      
      const expData = await api.get(`/expenses/group/${id}`);
      setExpenses(expData);

      const recData = await api.get(`/recurring/group/${id}`);
      setRecurringBills(recData);
    } catch (err) {
      console.error(err);
      navigate('/groups');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroupDetails();
  }, [id]);

  // Sync split fields upon changing group members or amount
  useEffect(() => {
    if (group && expenseModalOpen) {
      const initialSplits = group.members.map(m => ({
        user: m.user._id,
        name: m.user.name,
        amount: '',
        percentage: Math.round((100 / group.members.length) * 100) / 100
      }));
      setExpSplits(initialSplits);
      setExpPaidBy(user._id);
      setExpCurrency(group.baseCurrency);
    }
  }, [group, expenseModalOpen]);

  const handleToggleSimplify = async (val) => {
    try {
      await api.put(`/groups/${id}`, { simplifyDebts: val });
      await fetchGroupDetails();
    } catch (err) {
      console.error(err);
    }
  };

  const handleExpenseSubmit = async (e) => {
    e.preventDefault();
    if (!expDesc || !expAmount || Number(expAmount) <= 0) {
      return setExpenseError('Please enter description and valid amount');
    }

    setExpenseError('');
    setSubmittingExpense(true);

    try {
      let formattedSplits = [];
      const totalAmount = Number(expAmount);

      if (expSplitType === 'equal') {
        formattedSplits = expSplits.map(s => ({ user: s.user, amount: totalAmount / expSplits.length }));
      } else if (expSplitType === 'exact') {
        let exactSum = 0;
        formattedSplits = expSplits.map(s => {
          exactSum += Number(s.amount || 0);
          return { user: s.user, amount: Number(s.amount || 0) };
        });
        if (Math.abs(exactSum - totalAmount) > 0.05) {
          throw new Error(`Sum of custom shares (${exactSum}) must equal total expense amount (${totalAmount})`);
        }
      } else {
        let percentSum = 0;
        formattedSplits = expSplits.map(s => {
          percentSum += Number(s.percentage || 0);
          return { 
            user: s.user, 
            amount: (totalAmount * (Number(s.percentage || 0) / 100)),
            percentage: Number(s.percentage || 0) 
          };
        });
        if (Math.abs(percentSum - 100) > 0.1) {
          throw new Error('Sum of percentages must equal 100%');
        }
      }

      const postedExpense = await api.post('/expenses', {
        description: expDesc,
        amount: totalAmount,
        currency: expCurrency,
        groupId: id,
        splitType: expSplitType,
        splits: formattedSplits,
        category: expCategory,
        exchangeRate: 1.0
      });

      if (selectedFile && postedExpense._id) {
        const formData = new FormData();
        formData.append('attachment', selectedFile);
        await api.postMultipart(`/expenses/${postedExpense._id}/attachments`, formData);
      }

      setExpenseModalOpen(false);
      setExpDesc('');
      setExpAmount('');
      setSelectedFile(null);
      await fetchGroupDetails();
    } catch (err) {
      setExpenseError(err.message || 'Failed to log expense');
    } finally {
      setSubmittingExpense(false);
    }
  };

  const handleCreateRecurring = async (e) => {
    e.preventDefault();
    if (!recDesc || !recAmount || Number(recAmount) <= 0) {
      return setRecurringError('Please enter description and valid amount');
    }

    setRecurringError('');
    setSubmittingRecurring(true);

    try {
      const splitsEqual = group.members.map(m => ({
        user: m.user._id,
        amount: Number(recAmount) / group.members.length
      }));

      await api.post('/recurring', {
        groupId: id,
        description: recDesc,
        amount: Number(recAmount),
        currency: group.baseCurrency,
        category: recCategory,
        paidBy: user._id,
        splitType: 'equal',
        splits: splitsEqual,
        frequency: recFrequency,
        startDate: new Date()
      });

      setRecurringModalOpen(false);
      setRecDesc('');
      setRecAmount('');
      await fetchGroupDetails();
    } catch (err) {
      setRecurringError(err.message || 'Failed to create subscription template');
    } finally {
      setSubmittingRecurring(false);
    }
  };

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
        await api.post('/settlements', {
          groupId: id,
          payeeId: selectedDebt.to,
          amount: Number(settleAmount),
          currency: group.baseCurrency
        });
        setSettleModalOpen(false);
        await fetchGroupDetails();
      } else {
        // Razorpay payment integration
        const orderData = await api.post('/settlements/razorpay/create-order', {
          groupId: id,
          payeeId: selectedDebt.to,
          amount: Number(settleAmount),
          currency: group.baseCurrency
        });

        if (orderData.isMock) {
          // Open mock simulation modal
          setActiveRzpOrder(orderData);
          setSettleModalOpen(false);
          setShowRzpMockModal(true);
        } else {
          const isLoaded = await loadRazorpayScript();
          if (!isLoaded) {
            throw new Error('Razorpay SDK failed to load. Please verify your connection.');
          }

          const options = {
            key: orderData.keyId,
            amount: orderData.amount,
            currency: orderData.currency,
            name: 'Splitwise++',
            description: `Settle debt in ${group.name}`,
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
                await fetchGroupDetails();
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
      await fetchGroupDetails();
    } catch (err) {
      alert(err.message || 'Simulation verification failed');
    } finally {
      setSettling(false);
    }
  };

  const handleInviteUser = async (e) => {
    e.preventDefault();
    if (!inviteEmail) return setInviteError('Email is required');
    
    setInviteError('');
    setInviting(true);

    try {
      await api.post(`/groups/${id}/members`, {
        email: inviteEmail,
        role: inviteRole
      });
      setInviteModalOpen(false);
      setInviteEmail('');
      await fetchGroupDetails();
    } catch (err) {
      setInviteError(err.message || 'Failed to add user to group');
    } finally {
      setInviting(false);
    }
  };

  const handleRemoveMember = async (userId) => {
    if (!window.confirm('Are you sure you want to remove this member from the group?')) return;
    try {
      await api.delete(`/groups/${id}/members/${userId}`);
      await fetchGroupDetails();
    } catch (err) {
      alert(err.message || 'Failed to remove member');
    }
  };

  const handleTriggerRecurring = async (billId) => {
    try {
      await api.post(`/recurring/${billId}/trigger`);
      alert('Subscription bill posted successfully!');
      await fetchGroupDetails();
    } catch (err) {
      alert(err.message || 'Failed to trigger billing');
    }
  };

  const handleDeleteExpense = async (expId) => {
    if (!window.confirm('Delete this expense transaction permanently?')) return;
    try {
      await api.delete(`/expenses/${expId}`);
      await fetchGroupDetails();
    } catch (err) {
      alert(err.message || 'Failed to delete expense');
    }
  };

  const openSettleModal = (debt) => {
    setSelectedDebt(debt);
    setSettleAmount(debt.amount);
    setPaymentMethod('cash');
    setSettleError('');
    setSettleModalOpen(true);
  };

  if (loading) {
    return (
      <div className="flex-center" style={{ height: '80vh' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Loading group details...</p>
      </div>
    );
  }

  const userMembership = group.members.find(m => m.user._id.toString() === user._id.toString());
  const isGroupAdmin = userMembership && userMembership.role === 'group_admin';

  return (
    <div className="main-content">
      {/* Top Header details */}
      <div className="top-bar">
        <div>
          <h1 className="top-bar-title">{group.name}</h1>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Category: {group.category} • Base currency: {group.baseCurrency}
          </span>
        </div>
        
        <div className="top-bar-actions">
          <button className="btn btn-secondary" onClick={() => setInviteModalOpen(true)}>
            <Users size={16} />
            <span>Invite Members</span>
          </button>
          
          <button className="btn btn-primary" onClick={() => setExpenseModalOpen(true)}>
            <Plus size={16} />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* Tabs list */}
      <div className="section-container" style={{ paddingTop: '1.5rem' }}>
        <div className="tabs-header">
          <button className={`tab-btn ${activeTab === 'expenses' ? 'active' : ''}`} onClick={() => setActiveTab('expenses')}>
            Expenses
          </button>
          <button className={`tab-btn ${activeTab === 'balances' ? 'active' : ''}`} onClick={() => setActiveTab('balances')}>
            Balances & Debts
          </button>
          <button className={`tab-btn ${activeTab === 'recurring' ? 'active' : ''}`} onClick={() => setActiveTab('recurring')}>
            Subscriptions
          </button>
          <button className={`tab-btn ${activeTab === 'settings' ? 'active' : ''}`} onClick={() => setActiveTab('settings')}>
            Group Members
          </button>
        </div>

        {/* Tab 1: Expenses List */}
        {activeTab === 'expenses' && (
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <h2 className="mb-2" style={{ fontSize: '1.2rem', fontWeight: 600 }}>Expenses Feed</h2>
            
            {expenses.length === 0 ? (
              <p className="text-center" style={{ padding: '3rem', color: 'var(--text-muted)' }}>
                No expenses logged in this group. Start by clicking "Add Expense".
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {expenses.map((exp) => {
                  const isCreator = exp.paidBy && exp.paidBy._id.toString() === user._id.toString();
                  const isExpanded = activeExpenseDetailId === exp._id;
                  
                  return (
                    <div key={exp._id} className="glass-card" style={{ cursor: 'pointer', padding: '1.25rem' }} onClick={() => setActiveExpenseDetailId(isExpanded ? null : exp._id)}>
                      <div className="flex-between">
                        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                          <div className="activity-icon-wrap" style={{ color: 'var(--accent-light)' }}>
                            <DollarSign size={20} />
                          </div>
                          <div>
                            <h4 style={{ fontSize: '1.05rem', fontWeight: 600 }}>{exp.description}</h4>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                              Paid by {exp.paidBy ? exp.paidBy.name : 'Unknown'} • {new Date(exp.date).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <div style={{ textAlign: 'right' }}>
                            <p style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-primary)' }}>
                              {formatCurrency(exp.amount, exp.currency)}
                            </p>
                            <span className="badge badge-info" style={{ marginTop: '0.2rem' }}>
                              {exp.category}
                            </span>
                          </div>
                          
                          {(isCreator || isGroupAdmin) && (
                            <button className="btn-icon" onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteExpense(exp._id);
                            }}>
                              <Trash2 size={16} className="text-danger" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Expanded View */}
                      {isExpanded && (
                        <div style={{ borderTop: '1px solid var(--border-glass)', marginTop: '1rem', paddingTop: '1rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }} onClick={(e) => e.stopPropagation()}>
                          <div>
                            <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                              Splits breakdown:
                            </p>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                              {exp.splits.map((split, i) => (
                                <div key={i} className="flex-between" style={{ fontSize: '0.85rem' }}>
                                  <span style={{ color: 'var(--text-secondary)' }}>{split.user ? split.user.name : 'Unknown'}</span>
                                  <span style={{ fontWeight: 600 }}>{formatCurrency(split.amount, exp.currency)}</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div>
                            <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                              Attachments:
                            </p>
                            {exp.attachments && exp.attachments.length > 0 ? (
                              exp.attachments.map((file, i) => (
                                <a 
                                  key={i} 
                                  href={`http://localhost:5000${file.url}`} 
                                  target="_blank" 
                                  rel="noreferrer" 
                                  className="btn btn-secondary" 
                                  style={{ display: 'inline-flex', gap: '0.5rem', fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
                                >
                                  <Paperclip size={14} />
                                  <span>{file.name}</span>
                                </a>
                              ))
                            ) : (
                              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No receipt uploaded</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Balances & Debts */}
        {activeTab === 'balances' && (
          <div className="grid-2col">
            <div className="glass-panel" style={{ padding: '2rem' }}>
              <h2 className="mb-2" style={{ fontSize: '1.2rem', fontWeight: 600 }}>Group Wallet Nets</h2>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {balances.map((member) => {
                  const bal = member.netBalance;
                  return (
                    <div key={member.userId} className="activity-item">
                      <div className="activity-details">
                        <img 
                          src={member.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'} 
                          alt={member.name} 
                          className="member-avatar"
                          style={{ width: '36px', height: '36px' }}
                        />
                        <div>
                          <p style={{ fontSize: '0.95rem', fontWeight: 600 }}>{member.name}</p>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{member.email}</span>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        {bal > 0 ? (
                          <span className="text-success" style={{ fontWeight: 700, fontSize: '1.1rem' }}>
                            Owed {formatCurrency(bal, group.baseCurrency)}
                          </span>
                        ) : bal < 0 ? (
                          <span className="text-danger" style={{ fontWeight: 700, fontSize: '1.1rem' }}>
                            Owes {formatCurrency(Math.abs(bal), group.baseCurrency)}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>Settled</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '2rem' }}>
              <div className="flex-between mb-2">
                <h2 style={{ fontSize: '1.2rem', fontWeight: 600 }}>Settle Up Debts</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <label htmlFor="simplifyCheck" style={{ margin: 0, fontSize: '0.85rem' }}>Simplify Debts</label>
                  <input 
                    type="checkbox" 
                    id="simplifyCheck"
                    checked={group.simplifyDebts}
                    onChange={(e) => handleToggleSimplify(e.target.checked)}
                    style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                  />
                </div>
              </div>

              {simplifiedDebts.length === 0 ? (
                <div className="text-center" style={{ padding: '3rem 1rem' }}>
                  <Check size={32} className="text-success" style={{ marginBottom: '0.5rem' }} />
                  <p style={{ color: 'var(--text-secondary)' }}>All balances settled in this group!</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {simplifiedDebts.map((debt, index) => {
                    const isMyDebt = debt.from === user._id.toString();
                    return (
                      <div key={index} className="activity-item">
                        <div style={{ fontSize: '0.9rem' }}>
                          <strong>{debt.fromName}</strong> owes <strong>{debt.toName}</strong>
                          <p style={{ fontWeight: 700, color: 'var(--accent-light)', fontSize: '1.05rem', marginTop: '0.2rem' }}>
                            {formatCurrency(debt.amount, group.baseCurrency)}
                          </p>
                        </div>

                        {isMyDebt && (
                          <button className="btn btn-primary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }} onClick={() => openSettleModal(debt)}>
                            Pay
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Recurring Bills */}
        {activeTab === 'recurring' && (
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <div className="flex-between mb-2">
              <h2 style={{ fontSize: '1.2rem', fontWeight: 600 }}>Recurring Billing Templates</h2>
              <button className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }} onClick={() => setRecurringModalOpen(true)}>
                <Plus size={16} />
                <span>Add Subscription</span>
              </button>
            </div>

            {recurringBills.length === 0 ? (
              <p className="text-center" style={{ padding: '3rem', color: 'var(--text-muted)' }}>
                No active recurring bills set up. Add templates like monthly rent or Netflix.
              </p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
                {recurringBills.map((bill) => (
                  <div key={bill._id} className="glass-card flex-between">
                    <div>
                      <h4 style={{ fontSize: '1.05rem', fontWeight: 600 }}>{bill.description}</h4>
                      <p style={{ fontSize: '0.85rem', color: 'var(--accent-light)', fontWeight: 600, marginTop: '0.2rem' }}>
                        {formatCurrency(bill.amount, bill.currency)} • {bill.frequency}
                      </p>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Next bill due: {new Date(bill.nextDueDate).toLocaleDateString()}
                      </span>
                    </div>

                    <button className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', display: 'flex', gap: '0.3rem', fontSize: '0.8rem' }} onClick={() => handleTriggerRecurring(bill._id)}>
                      <Play size={12} />
                      <span>Post Now</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Members list */}
        {activeTab === 'settings' && (
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <h2 className="mb-2" style={{ fontSize: '1.2rem', fontWeight: 600 }}>Group Members Directory</h2>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {group.members.map((member) => {
                const isAdmin = member.role === 'group_admin';
                return (
                  <div key={member.user._id} className="activity-item">
                    <div className="activity-details">
                      <img 
                        src={member.user.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'} 
                        alt={member.user.name} 
                        className="member-avatar"
                        style={{ width: '40px', height: '40px' }}
                      />
                      <div>
                        <p style={{ fontSize: '0.95rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span>{member.user.name}</span>
                          {isAdmin && (
                            <span className="badge badge-success" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem' }}>
                              Group Admin
                            </span>
                          )}
                        </p>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{member.user.email}</span>
                      </div>
                    </div>

                    {isGroupAdmin && member.user._id.toString() !== user._id.toString() && (
                      <button className="btn-icon" onClick={() => handleRemoveMember(member.user._id)}>
                        <Trash2 size={16} className="text-danger" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Expense Modal */}
      {expenseModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ maxWidth: '600px' }}>
            <h2 className="modal-title">Log Group Expense</h2>
            {expenseError && (
              <div className="badge badge-danger mb-2" style={{ width: '100%', padding: '0.75rem' }}>
                {expenseError}
              </div>
            )}

            <form onSubmit={handleExpenseSubmit}>
              <div className="mb-2">
                <label>Description</label>
                <input 
                  type="text" 
                  placeholder="e.g. Uber ride home, Grocery shopping" 
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }} className="mb-2">
                <div>
                  <label>Amount</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    placeholder="0.00" 
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label>Currency</label>
                  <select value={expCurrency} onChange={(e) => setExpCurrency(e.target.value)}>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="INR">INR (₹)</option>
                    <option value="CAD">CAD (CA$)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }} className="mb-2">
                <div>
                  <label>Category</label>
                  <select value={expCategory} onChange={(e) => setExpCategory(e.target.value)}>
                    <option value="Other">Other</option>
                    <option value="Food">Food / Groceries</option>
                    <option value="Rent">Rent / Bills</option>
                    <option value="Travel">Travel / Gas</option>
                    <option value="Entertainment">Entertainment</option>
                  </select>
                </div>
                <div>
                  <label>Split Type</label>
                  <select value={expSplitType} onChange={(e) => setExpSplitType(e.target.value)}>
                    <option value="equal">Split Equally</option>
                    <option value="exact">Custom Exact Amounts</option>
                    <option value="percentage">Custom Percentages</option>
                  </select>
                </div>
              </div>

              {/* Custom Split Matrix */}
              {expSplitType !== 'equal' && (
                <div className="split-selector">
                  <p style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    Distribute Shares:
                  </p>
                  <div className="member-split-list">
                    {expSplits.map((split, i) => (
                      <div key={split.user} className="member-split-row">
                        <span style={{ fontSize: '0.85rem' }}>{split.name}</span>
                        {expSplitType === 'exact' ? (
                          <input 
                            type="number" 
                            step="0.01" 
                            placeholder="0.00" 
                            className="split-input"
                            value={split.amount}
                            onChange={(e) => {
                              const copy = [...expSplits];
                              copy[i].amount = e.target.value;
                              setExpSplits(copy);
                            }}
                          />
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <input 
                              type="number" 
                              placeholder="0" 
                              className="split-input"
                              value={split.percentage}
                              onChange={(e) => {
                                const copy = [...expSplits];
                                copy[i].percentage = e.target.value;
                                setExpSplits(copy);
                              }}
                            />
                            <span style={{ fontSize: '0.85rem' }}>%</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Receipt File upload */}
              <div className="mb-3">
                <label>Receipt Attachment</label>
                <div style={{ position: 'relative', marginTop: '0.5rem' }}>
                  <input 
                    type="file" 
                    id="receiptUpload" 
                    onChange={(e) => setSelectedFile(e.target.files[0])}
                    style={{ display: 'none' }}
                  />
                  <label htmlFor="receiptUpload" className="btn btn-secondary" style={{ width: '100%', cursor: 'pointer', margin: 0 }}>
                    <Upload size={16} />
                    <span>{selectedFile ? selectedFile.name : 'Choose receipt photo...'}</span>
                  </label>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setExpenseModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submittingExpense}>
                  {submittingExpense ? 'Logging...' : 'Submit Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Subscription Modal */}
      {recurringModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel">
            <h2 className="modal-title">Set Up Subscription Template</h2>
            {recurringError && (
              <div className="badge badge-danger mb-2" style={{ width: '100%', padding: '0.75rem' }}>
                {recurringError}
              </div>
            )}

            <form onSubmit={handleCreateRecurring}>
              <div className="mb-2">
                <label>Billing Description</label>
                <input 
                  type="text" 
                  placeholder="e.g. Netflix Premium, Gym membership, WiFi rent" 
                  value={recDesc}
                  onChange={(e) => setRecDesc(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }} className="mb-2">
                <div>
                  <label>Amount ({group.baseCurrency})</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    placeholder="0.00" 
                    value={recAmount}
                    onChange={(e) => setRecAmount(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label>Frequency</label>
                  <select value={recFrequency} onChange={(e) => setRecFrequency(e.target.value)}>
                    <option value="daily">Daily (Test/Demo)</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
              </div>

              <div className="mb-3">
                <label>Category</label>
                <select value={recCategory} onChange={(e) => setRecCategory(e.target.value)}>
                  <option value="Rent">Rent / Room utility</option>
                  <option value="Entertainment">Entertainment subscription</option>
                  <option value="Food">Food / Pantry delivery</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setRecurringModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submittingRecurring}>
                  {submittingRecurring ? 'Setting up...' : 'Create Subscription'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Settle Up Modal */}
      {settleModalOpen && selectedDebt && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel">
            <h2 className="modal-title">Settle Debt Transaction</h2>
            {settleError && (
              <div className="badge badge-danger mb-2" style={{ width: '100%', padding: '0.75rem' }}>
                {settleError}
              </div>
            )}

            <form onSubmit={handleSettleSubmit}>
              <div className="mb-2">
                <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)' }}>
                  Paying to: <strong>{selectedDebt.toName}</strong>
                </p>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Group Base: {group.baseCurrency}
                </p>
              </div>

              <div className="mb-2">
                <label>Amount to Settle ({group.baseCurrency})</label>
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
                <label>Payment Mode</label>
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
                  Recording cash requires the recipient ({selectedDebt.toName}) to approve the settlement before balances recalculate.
                </p>
              )}

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setSettleModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={settling}>
                  {settling ? 'Processing...' : `Confirm Payment`}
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

      {/* Invite Modal */}
      {inviteModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel">
            <h2 className="modal-title">Invite Member to Group</h2>
            {inviteError && (
              <div className="badge badge-danger mb-2" style={{ width: '100%', padding: '0.75rem' }}>
                {inviteError}
              </div>
            )}

            <form onSubmit={handleInviteUser}>
              <div className="mb-2">
                <label>User Email Address</label>
                <input 
                  type="email" 
                  placeholder="e.g. roomie@example.com" 
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  required
                />
              </div>

              <div className="mb-3">
                <label>Membership Role</label>
                <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value)}>
                  <option value="member">Standard Member</option>
                  <option value="group_admin">Group Admin</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setInviteModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={inviting}>
                  {inviting ? 'Sending Invite...' : 'Add to Group'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
