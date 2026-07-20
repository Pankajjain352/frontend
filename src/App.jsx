import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CurrencyProvider } from './context/CurrencyContext';
import Sidebar from './components/Sidebar';
import Login from './views/Login';
import Register from './views/Register';
import Dashboard from './views/Dashboard';
import Groups from './views/Groups';
import GroupDetail from './views/GroupDetail';
import Analytics from './views/Analytics';
import Notifications from './views/Notifications';
import Profile from './views/Profile';
import AdminPanel from './views/AdminPanel';
import { Menu } from 'lucide-react';

// Wrapper for private routing
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex-center" style={{ height: '100vh', backgroundColor: 'var(--bg-primary)' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Authenticating...</p>
      </div>
    );
  }

  return user ? children : <Navigate to="/login" replace />;
}

// Wrapper for Platform Admin Only routing
function AdminRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex-center" style={{ height: '100vh', backgroundColor: 'var(--bg-primary)' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Authenticating...</p>
      </div>
    );
  }

  return user && user.role === 'platform_admin' ? children : <Navigate to="/" replace />;
}

function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app-layout">
      {/* Mobile Menu Trigger Header */}
      <style>{`
        .mobile-header {
          display: none;
          background: rgba(10, 14, 23, 0.85);
          backdrop-filter: blur(10px);
          border-bottom: 1px solid var(--border-glass);
          padding: 0.75rem 1.5rem;
          align-items: center;
          justify-content: space-between;
          position: sticky;
          top: 0;
          z-index: 40;
        }

        .mobile-header-title {
          font-weight: 700;
          font-size: 1.1rem;
          color: var(--text-primary);
        }

        @media (max-width: 900px) {
          .mobile-header {
            display: flex;
          }
        }
      `}</style>
      
      <div className="mobile-header">
        <span className="mobile-header-title">Splitwise++</span>
        <button className="btn-icon" onClick={() => setSidebarOpen(true)}>
          <Menu size={22} />
        </button>
      </div>

      <Sidebar isOpen={sidebarOpen} toggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
      
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/groups" element={<Groups />} />
        <Route path="/groups/:id" element={<GroupDetail />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/admin" element={<AdminRoute><AdminPanel /></AdminRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CurrencyProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/*" element={<ProtectedRoute><MainLayout /></ProtectedRoute>} />
          </Routes>
        </Router>
      </CurrencyProvider>
    </AuthProvider>
  );
}
