import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { api } from '../utils/api';
import { User, Shield, Key } from 'lucide-react';

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const { refreshRates } = useCurrency();
  
  // Profile state
  const [name, setName] = useState(user.name);
  const [currency, setCurrency] = useState(user.preferredCurrency);
  const [picUrl, setPicUrl] = useState(user.profilePic || '');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Security state
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [securityMsg, setSecurityMsg] = useState('');
  const [securityErr, setSecurityErr] = useState('');
  const [savingSecurity, setSavingSecurity] = useState(false);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    setSavingProfile(true);

    try {
      await updateProfile({
        name,
        preferredCurrency: currency,
        profilePic: picUrl
      });
      setProfileMsg('Profile updated successfully!');
      refreshRates(); // Refresh currency context with new preferred rates
    } catch (err) {
      setProfileErr(err.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!oldPassword || !newPassword) {
      return setSecurityErr('Please enter both passwords');
    }

    setSecurityMsg('');
    setSecurityErr('');
    setSavingSecurity(true);

    try {
      await api.post('/auth/reset-password', { oldPassword, newPassword });
      setSecurityMsg('Password updated successfully!');
      setOldPassword('');
      setNewPassword('');
    } catch (err) {
      setSecurityErr(err.message || 'Failed to reset password');
    } finally {
      setSavingSecurity(false);
    }
  };

  return (
    <div className="main-content">
      <div className="top-bar">
        <h1 className="top-bar-title">Account Settings</h1>
      </div>

      <div className="section-container" style={{ paddingTop: '2.5rem', maxWidth: '900px' }}>
        <div className="grid-2col">
          {/* General settings form */}
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <h2 className="mb-2" style={{ fontSize: '1.2rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <User size={18} className="text-success" />
              <span>Personal Details</span>
            </h2>

            {profileMsg && (
              <div className="badge badge-success mb-2" style={{ width: '100%', padding: '0.75rem' }}>
                {profileMsg}
              </div>
            )}
            {profileErr && (
              <div className="badge badge-danger mb-2" style={{ width: '100%', padding: '0.75rem' }}>
                {profileErr}
              </div>
            )}

            <form onSubmit={handleProfileSubmit}>
              <div className="mb-2">
                <label htmlFor="profName">Full Name</label>
                <input 
                  type="text" 
                  id="profName" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  required
                />
              </div>

              <div className="mb-2">
                <label htmlFor="profCur">Preferred Currency</label>
                <select id="profCur" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="INR">INR (₹)</option>
                  <option value="CAD">CAD (CA$)</option>
                </select>
              </div>

              <div className="mb-3">
                <label htmlFor="profPic">Avatar URL</label>
                <input 
                  type="text" 
                  id="profPic" 
                  placeholder="https://example.com/avatar.jpg"
                  value={picUrl} 
                  onChange={(e) => setPicUrl(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          </div>

          {/* Security details form */}
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <h2 className="mb-2" style={{ fontSize: '1.2rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Key size={18} className="text-warning" />
              <span>Change Password</span>
            </h2>

            {securityMsg && (
              <div className="badge badge-success mb-2" style={{ width: '100%', padding: '0.75rem' }}>
                {securityMsg}
              </div>
            )}
            {securityErr && (
              <div className="badge badge-danger mb-2" style={{ width: '100%', padding: '0.75rem' }}>
                {securityErr}
              </div>
            )}

            <form onSubmit={handlePasswordSubmit}>
              <div className="mb-2">
                <label htmlFor="oldPass">Current Password</label>
                <input 
                  type="password" 
                  id="oldPass" 
                  placeholder="••••••••"
                  value={oldPassword} 
                  onChange={(e) => setOldPassword(e.target.value)}
                  required
                />
              </div>

              <div className="mb-3">
                <label htmlFor="newPass">New Password</label>
                <input 
                  type="password" 
                  id="newPass" 
                  placeholder="••••••••"
                  value={newPassword} 
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary" disabled={savingSecurity}>
                {savingSecurity ? 'Changing...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
