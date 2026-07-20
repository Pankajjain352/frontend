import React, { useState, useEffect } from 'react';
import { api } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { 
  ShieldAlert, 
  Users, 
  Trash2, 
  AlertOctagon, 
  UserMinus, 
  UserCheck, 
  Database,
  BarChart
} from 'lucide-react';

export default function AdminPanel() {
  const { user: currentUser } = useAuth();
  const { formatCurrency } = useCurrency();
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('stats');

  const fetchAdminData = async () => {
    try {
      const statsData = await api.get('/admin/stats');
      setStats(statsData);
      
      const usersData = await api.get('/admin/users');
      setUsers(usersData);

      const groupsData = await api.get('/admin/groups');
      setGroups(groupsData);
    } catch (err) {
      console.error('Failed to load admin moderation dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleToggleUserBan = async (userToModify) => {
    const newStatus = userToModify.status === 'banned' ? 'active' : 'banned';
    if (!window.confirm(`Are you sure you want to ${newStatus === 'banned' ? 'ban' : 'unban'} user ${userToModify.name}?`)) return;

    try {
      await api.put(`/admin/users/${userToModify._id}/role`, { status: newStatus });
      await fetchAdminData();
    } catch (err) {
      alert(err.message || 'Failed to update user status');
    }
  };

  const handleToggleAdminRole = async (userToModify) => {
    const newRole = userToModify.role === 'platform_admin' ? 'user' : 'platform_admin';
    if (!window.confirm(`Toggle admin status for user ${userToModify.name}?`)) return;

    try {
      await api.put(`/admin/users/${userToModify._id}/role`, { role: newRole });
      await fetchAdminData();
    } catch (err) {
      alert(err.message || 'Failed to update user role');
    }
  };

  const handleForcedDeleteGroup = async (groupId) => {
    if (!window.confirm('WARNING: This will permanently delete the group, all its expenses, and settlements. This action is irreversible. Proceed?')) return;

    try {
      await api.delete(`/admin/groups/${groupId}`);
      await fetchAdminData();
    } catch (err) {
      alert(err.message || 'Failed to delete group');
    }
  };

  if (loading) {
    return (
      <div className="flex-center" style={{ height: '80vh' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Loading platform moderation utilities...</p>
      </div>
    );
  }

  return (
    <div className="main-content">
      <div className="top-bar">
        <h1 className="top-bar-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <ShieldAlert className="text-danger" size={24} />
          <span>Platform Administration Panel</span>
        </h1>
      </div>

      <div className="section-container" style={{ paddingTop: '1.5rem' }}>
        <div className="tabs-header">
          <button className={`tab-btn ${activeTab === 'stats' ? 'active' : ''}`} onClick={() => setActiveTab('stats')}>
            Platform Statistics
          </button>
          <button className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`} onClick={() => setActiveTab('users')}>
            User Accounts ({users.length})
          </button>
          <button className={`tab-btn ${activeTab === 'groups' ? 'active' : ''}`} onClick={() => setActiveTab('groups')}>
            Active Expense Groups ({groups.length})
          </button>
        </div>

        {/* Tab 1: Stats breakdown */}
        {activeTab === 'stats' && stats && (
          <div>
            <div className="dashboard-grid" style={{ padding: '0 0 2rem 0' }}>
              <div className="stat-widget glass-panel">
                <div className="stat-icon blue">
                  <Users size={24} />
                </div>
                <div>
                  <div className="stat-label">Total Active Users</div>
                  <div className="stat-value">{stats.users}</div>
                </div>
              </div>

              <div className="stat-widget glass-panel">
                <div className="stat-icon green">
                  <Database size={24} />
                </div>
                <div>
                  <div className="stat-label">Total Expense Groups</div>
                  <div className="stat-value">{stats.groups}</div>
                </div>
              </div>

              <div className="stat-widget glass-panel">
                <div className="stat-icon red">
                  <BarChart size={24} />
                </div>
                <div>
                  <div className="stat-label">Total Expense Volume</div>
                  <div className="stat-value">{formatCurrency(stats.totalVolumeUSD, 'USD')}</div>
                </div>
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '2.5rem' }}>
              <h2 className="mb-2" style={{ fontSize: '1.25rem', fontWeight: 600 }}>System Integrity Report</h2>
              <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6', fontSize: '0.95rem' }}>
                This dashboard allows system platform moderators to monitor registered user lists, toggle administrative credentials,
                censure accounts failing transaction integrity checks (banning accounts), and force-delete groups violating platform content rules.
              </p>
              <div className="glass-card mt-3" style={{ padding: '1rem', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <AlertOctagon className="text-danger" size={24} />
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Total Settlement Volume successfully routed: <strong>{formatCurrency(stats.totalSettledUSD, 'USD')}</strong> (USD Equivalent)
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Users Moderation */}
        {activeTab === 'users' && (
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <h2 className="mb-2" style={{ fontSize: '1.2rem', fontWeight: 600 }}>Register Directory Moderation</h2>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {users.map((u) => {
                const isSelf = u._id === currentUser._id;
                const isBanned = u.status === 'banned';
                
                return (
                  <div key={u._id} className="activity-item" style={{ opacity: isBanned ? 0.6 : 1 }}>
                    <div className="activity-details">
                      <img 
                        src={u.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'} 
                        alt={u.name} 
                        className="member-avatar"
                        style={{ width: '40px', height: '40px' }}
                      />
                      <div>
                        <p style={{ fontSize: '0.95rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span>{u.name}</span>
                          <span className={`badge ${u.role === 'platform_admin' ? 'badge-success' : 'badge-info'}`}>
                            {u.role}
                          </span>
                          {isBanned && <span className="badge badge-danger">Banned</span>}
                        </p>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{u.email}</span>
                      </div>
                    </div>

                    {!isSelf && (
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={() => handleToggleAdminRole(u)}>
                          {u.role === 'platform_admin' ? 'Demote Admin' : 'Make Admin'}
                        </button>
                        <button className={`btn ${isBanned ? 'btn-success' : 'btn-danger'}`} style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={() => handleToggleUserBan(u)}>
                          {isBanned ? 'Unban User' : 'Ban User'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 3: Groups Moderation */}
        {activeTab === 'groups' && (
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <h2 className="mb-2" style={{ fontSize: '1.2rem', fontWeight: 600 }}>Active Groups Directory</h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {groups.map((g) => (
                <div key={g._id} className="activity-item">
                  <div>
                    <h4 style={{ fontSize: '1.05rem', fontWeight: 600 }}>{g.name}</h4>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                      Created by {g.createdBy ? g.createdBy.name : 'System'} • {g.members.length} members joined • Base: {g.baseCurrency}
                    </p>
                  </div>

                  <button className="btn btn-danger" style={{ padding: '0.4rem 0.8rem', display: 'flex', gap: '0.3rem', fontSize: '0.8rem' }} onClick={() => handleForcedDeleteGroup(g._id)}>
                    <Trash2 size={14} />
                    <span>Terminate Group</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
