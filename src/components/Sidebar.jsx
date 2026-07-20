import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { 
  LayoutDashboard, 
  Users, 
  PieChart, 
  Bell, 
  ShieldAlert, 
  User, 
  LogOut, 
  Wallet, 
  Plus,
  X
} from 'lucide-react';

export default function Sidebar({ isOpen, toggleSidebar }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [groups, setGroups] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  useEffect(() => {
    if (user) {
      // Fetch quick groups list
      api.get('/groups')
        .then(data => setGroups(data.slice(0, 5))) // Show top 5 groups
        .catch(err => console.error(err));

      // Fetch notification count
      const fetchNotificationCount = () => {
        api.get('/notifications')
          .then(data => {
            const count = data.filter(n => !n.isRead).length;
            setUnreadNotifications(count);
          })
          .catch(err => console.error(err));
      };

      fetchNotificationCount();
      const interval = setInterval(fetchNotificationCount, 15000); // poll every 15s
      return () => clearInterval(interval);
    }
  }, [user, location]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/groups', label: 'My Groups', icon: Users },
    { path: '/analytics', label: 'Analytics & Budgets', icon: PieChart },
    { 
      path: '/notifications', 
      label: 'Notifications', 
      icon: Bell,
      badge: unreadNotifications > 0 ? unreadNotifications : null 
    },
    { path: '/profile', label: 'Profile Settings', icon: User },
  ];

  if (user && user.role === 'platform_admin') {
    navItems.push({ path: '/admin', label: 'Platform Admin', icon: ShieldAlert });
  }

  const sidebarClass = `sidebar glass-panel ${isOpen ? 'open' : ''}`;

  return (
    <>
      {/* Styles injected specifically for sidebar layout & mobile drawer */}
      <style>{`
        .sidebar {
          display: flex;
          flex-direction: column;
          height: 100vh;
          width: 260px;
          border-radius: 0;
          border-top: none;
          border-bottom: none;
          border-left: none;
          padding: 1.5rem;
          position: sticky;
          top: 0;
          z-index: 50;
        }

        .sidebar-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 2.5rem;
        }

        .sidebar-logo {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          text-decoration: none;
          color: var(--text-primary);
          font-weight: 700;
          font-size: 1.4rem;
        }

        .sidebar-logo-icon {
          color: var(--accent-light);
        }

        .sidebar-close-btn {
          display: none;
          background: transparent;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
        }

        .sidebar-menu {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          flex-grow: 1;
        }

        .sidebar-link {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.75rem 1rem;
          border-radius: var(--radius-sm);
          color: var(--text-secondary);
          text-decoration: none;
          font-weight: 600;
          font-size: 0.95rem;
          transition: var(--transition-smooth);
        }

        .sidebar-link-left {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .sidebar-link:hover {
          color: var(--text-primary);
          background: rgba(255, 255, 255, 0.03);
          transform: translateX(4px);
        }

        .sidebar-link.active {
          color: var(--text-primary);
          background: rgba(99, 102, 241, 0.15);
          border: 1px solid var(--border-glow);
        }

        .sidebar-badge {
          background: var(--danger-color);
          color: #fff;
          font-size: 0.75rem;
          font-weight: 700;
          padding: 0.15rem 0.4rem;
          border-radius: 10px;
        }

        .sidebar-divider {
          height: 1px;
          background: var(--border-glass);
          margin: 1.5rem 0;
        }

        .sidebar-groups-section {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          margin-bottom: 2rem;
        }

        .sidebar-section-title {
          font-size: 0.75rem;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--text-muted);
          font-weight: 700;
          margin-bottom: 0.5rem;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .sidebar-group-item {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.5rem 0.75rem;
          border-radius: var(--radius-sm);
          color: var(--text-secondary);
          text-decoration: none;
          font-size: 0.9rem;
          transition: var(--transition-smooth);
        }

        .sidebar-group-item:hover {
          color: var(--text-primary);
          background: rgba(255, 255, 255, 0.02);
        }

        .sidebar-group-avatar {
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: var(--bg-tertiary);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.75rem;
          font-weight: 700;
          color: var(--accent-light);
        }

        .sidebar-footer {
          margin-top: auto;
        }

        .logout-btn {
          width: 100%;
          justify-content: flex-start;
          color: var(--text-secondary);
          background: transparent;
          border: 1px solid transparent;
        }

        .logout-btn:hover {
          color: var(--danger-color);
          background: var(--danger-glow);
          border-color: rgba(239, 68, 68, 0.1);
        }

        @media (max-width: 900px) {
          .sidebar {
            position: fixed;
            top: 0;
            left: -280px;
            width: 260px;
            height: 100vh;
            transition: var(--transition-smooth);
            z-index: 1000;
          }

          .sidebar.open {
            left: 0;
            box-shadow: 5px 0 25px rgba(0, 0, 0, 0.5);
          }

          .sidebar-close-btn {
            display: block;
          }
        }
      `}</style>

      <div className={sidebarClass}>
        <div className="sidebar-header">
          <Link to="/" className="sidebar-logo">
            <Wallet className="sidebar-logo-icon" size={24} />
            <span>Splitwise++</span>
          </Link>
          <button className="sidebar-close-btn" onClick={toggleSidebar}>
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-menu">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link 
                key={item.path} 
                to={item.path} 
                className={`sidebar-link ${isActive ? 'active' : ''}`}
                onClick={() => isOpen && toggleSidebar()}
              >
                <div className="sidebar-link-left">
                  <Icon size={18} />
                  <span>{item.label}</span>
                </div>
                {item.badge && <span className="sidebar-badge">{item.badge}</span>}
              </Link>
            );
          })}

          <div className="sidebar-divider" />

          {/* Quick Groups section */}
          <div className="sidebar-groups-section">
            <div className="sidebar-section-title">
              <span>My Groups</span>
              <Link to="/groups" style={{ color: 'inherit' }} title="Create Group">
                <Plus size={14} />
              </Link>
            </div>
            {groups.length === 0 ? (
              <div style={{ padding: '0 0.75rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                No groups joined yet
              </div>
            ) : (
              groups.map(group => (
                <Link 
                  key={group._id} 
                  to={`/groups/${group._id}`} 
                  className="sidebar-group-item"
                  onClick={() => isOpen && toggleSidebar()}
                >
                  <div className="sidebar-group-avatar">
                    {group.name.charAt(0)}
                  </div>
                  <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                    {group.name}
                  </span>
                </Link>
              ))
            )}
          </div>

          <div className="sidebar-footer">
            <button className="btn logout-btn" onClick={handleLogout}>
              <LogOut size={18} />
              <span>Sign Out</span>
            </button>
          </div>
        </nav>
      </div>
    </>
  );
}
