import React, { useState, useEffect } from 'react';
import { api } from '../utils/api';
import { 
  Bell, 
  Trash2, 
  Check, 
  CheckCheck,
  Zap
} from 'lucide-react';

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      const data = await api.get('/notifications');
      setNotifications(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      await fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      await fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      await fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const handleTriggerTest = async () => {
    try {
      await api.post('/notifications/test');
      await fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex-center" style={{ height: '80vh' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Loading notification feed...</p>
      </div>
    );
  }

  return (
    <div className="main-content">
      <div className="top-bar">
        <h1 className="top-bar-title">Notification Feed</h1>
        <div className="top-bar-actions">
          <button className="btn btn-secondary" onClick={handleTriggerTest}>
            <Zap size={16} />
            <span>Test Notification</span>
          </button>
          {notifications.some(n => !n.isRead) && (
            <button className="btn btn-primary" onClick={handleMarkAllRead}>
              <CheckCheck size={16} />
              <span>Mark All Read</span>
            </button>
          )}
        </div>
      </div>

      <div className="section-container" style={{ paddingTop: '2rem', maxWidth: '800px', margin: '0 auto' }}>
        {notifications.length === 0 ? (
          <div className="glass-panel text-center" style={{ padding: '4rem 2rem' }}>
            <Bell size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem' }} />
            <h2 className="mb-1" style={{ fontSize: '1.4rem' }}>Inbox is Empty</h2>
            <p style={{ color: 'var(--text-secondary)' }}>
              Any actions like added to group, pending settlements, or recurring triggers will show up here.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {notifications.map((n) => (
              <div 
                key={n._id} 
                className="glass-card flex-between" 
                style={{ 
                  padding: '1.25rem', 
                  borderLeft: n.isRead ? '1px solid var(--border-glass)' : '4px solid var(--accent-light)',
                  background: n.isRead ? 'rgba(31, 41, 55, 0.2)' : 'rgba(31, 41, 55, 0.4)'
                }}
              >
                <div style={{ flexGrow: 1, paddingRight: '1.5rem' }}>
                  <h4 style={{ fontSize: '1.05rem', fontWeight: 600, color: n.isRead ? 'var(--text-secondary)' : 'var(--text-primary)' }}>
                    {n.title}
                  </h4>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                    {n.message}
                  </p>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.5rem' }}>
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {!n.isRead && (
                    <button className="btn-icon" title="Mark Read" onClick={() => handleMarkRead(n._id)}>
                      <Check size={18} className="text-success" />
                    </button>
                  )}
                  <button className="btn-icon" title="Delete" onClick={() => handleDelete(n._id)}>
                    <Trash2 size={18} className="text-danger" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
