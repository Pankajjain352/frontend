import React, { createContext, useState, useEffect, useContext } from 'react';
import { api } from '../utils/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check if token and user info are stored
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    
    if (storedUser && token) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (err) {
        localStorage.removeItem('user');
        localStorage.removeItem('token');
      }
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const data = await api.post('/auth/login', { email, password });
      localStorage.setItem('token', data.token);
      
      const userDetails = {
        _id: data._id,
        name: data.name,
        email: data.email,
        role: data.role,
        preferredCurrency: data.preferredCurrency,
        profilePic: data.profilePic
      };
      localStorage.setItem('user', JSON.stringify(userDetails));
      setUser(userDetails);
      return userDetails;
    } finally {
      setLoading(false);
    }
  };

  const register = async (name, email, password, preferredCurrency) => {
    setLoading(true);
    try {
      const data = await api.post('/auth/register', { name, email, password, preferredCurrency });
      localStorage.setItem('token', data.token);
      
      const userDetails = {
        _id: data._id,
        name: data.name,
        email: data.email,
        role: data.role,
        preferredCurrency: data.preferredCurrency,
        profilePic: data.profilePic
      };
      localStorage.setItem('user', JSON.stringify(userDetails));
      setUser(userDetails);
      return userDetails;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  const updateProfile = async (profileData) => {
    const data = await api.put('/auth/profile', profileData);
    // Update local storage and state
    const userDetails = {
      _id: data._id,
      name: data.name,
      email: data.email,
      role: data.role,
      preferredCurrency: data.preferredCurrency,
      profilePic: data.profilePic
    };
    localStorage.setItem('user', JSON.stringify(userDetails));
    setUser(userDetails);
    return userDetails;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
