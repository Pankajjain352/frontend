import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { Plus, Users, FolderOpen } from 'lucide-react';

export default function Groups() {
  const { user } = useAuth();
  const { formatCurrency } = useCurrency();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Create group modal state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('General');
  const [baseCurrency, setBaseCurrency] = useState('USD');
  const [createError, setCreateError] = useState('');
  const [creating, setCreating] = useState(false);

  const fetchGroups = async () => {
    try {
      const data = await api.get('/groups');
      setGroups(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, []);

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!name) return setCreateError('Group name is required');
    
    setCreateError('');
    setCreating(true);

    try {
      await api.post('/groups', {
        name,
        description,
        category,
        baseCurrency
      });
      setCreateModalOpen(false);
      setName('');
      setDescription('');
      setCategory('General');
      setBaseCurrency('USD');
      await fetchGroups();
    } catch (err) {
      setCreateError(err.message || 'Failed to create group');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-center" style={{ height: '80vh' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Loading groups list...</p>
      </div>
    );
  }

  return (
    <div className="main-content">
      <div className="top-bar">
        <h1 className="top-bar-title">My Expense Groups</h1>
        <div className="top-bar-actions">
          <button className="btn btn-primary" onClick={() => setCreateModalOpen(true)}>
            <Plus size={18} />
            <span>Create Group</span>
          </button>
        </div>
      </div>

      <div className="section-container" style={{ paddingTop: '2rem' }}>
        {groups.length === 0 ? (
          <div className="glass-panel text-center" style={{ padding: '4rem 2rem' }}>
            <Users size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem' }} />
            <h2 className="mb-1" style={{ fontSize: '1.4rem' }}>No Groups Yet</h2>
            <p className="mb-3" style={{ color: 'var(--text-secondary)' }}>
              Create or join an expense group to start splitting bills and shared expenses.
            </p>
            <button className="btn btn-primary" onClick={() => setCreateModalOpen(true)}>
              <Plus size={18} />
              <span>Create Your First Group</span>
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
            {groups.map((group) => (
              <div key={group._id} className="glass-panel glass-card" style={{ padding: '1.75rem', position: 'relative' }}>
                <div className="badge badge-info" style={{ position: 'absolute', top: '1rem', right: '1rem' }}>
                  {group.category}
                </div>
                
                <h3 className="mb-1" style={{ fontSize: '1.2rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FolderOpen size={18} className="text-success" />
                  <span>{group.name}</span>
                </h3>
                
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', minHeight: '40px', marginBottom: '1.5rem' }}>
                  {group.description || 'No description provided.'}
                </p>

                <div className="flex-between" style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '1rem' }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    {group.members.length} member{group.members.length === 1 ? '' : 's'} • Base: {group.baseCurrency}
                  </span>
                  
                  <Link to={`/groups/${group._id}`} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                    View Expenses
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Group Modal */}
      {createModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel">
            <h2 className="modal-title">Create New Group</h2>
            {createError && (
              <div className="badge badge-danger mb-2" style={{ width: '100%', padding: '0.75rem' }}>
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateGroup}>
              <div className="mb-2">
                <label htmlFor="groupName">Group Name</label>
                <input 
                  type="text" 
                  id="groupName" 
                  placeholder="e.g., Euro Trip, Apartment roommates" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="mb-2">
                <label htmlFor="groupDesc">Description (Optional)</label>
                <textarea 
                  id="groupDesc" 
                  rows="3" 
                  placeholder="Add details about this group"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }} className="mb-3">
                <div>
                  <label htmlFor="groupCat">Category</label>
                  <select id="groupCat" value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="General">General</option>
                    <option value="Home">Home/Roommates</option>
                    <option value="Trip">Trip/Travel</option>
                    <option value="Partner">Partner/Relationship</option>
                    <option value="Project">Project/Classwork</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="groupCur">Base Currency</label>
                  <select id="groupCur" value={baseCurrency} onChange={(e) => setBaseCurrency(e.target.value)}>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="INR">INR (₹)</option>
                    <option value="CAD">CAD (CA$)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setCreateModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Creating...' : 'Create Group'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
