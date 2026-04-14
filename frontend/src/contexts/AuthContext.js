import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { getDeviceFingerprint } from '../services/fingerprint';

const AuthContext = createContext(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    try {
      const token = localStorage.getItem('fatecweek_token');
      if (!token) {
        setLoading(false);
        return;
      }

      await getDeviceFingerprint();
      const { data } = await api.get('/auth/me');
      setUser(data);
    } catch {
      localStorage.removeItem('fatecweek_token');
      localStorage.removeItem('fatecweek_user');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadUser(); }, [loadUser]);

  const login = async (ra, password) => {
    const fingerprint = await getDeviceFingerprint();
    const { data } = await api.post('/auth/login', { ra, password, deviceFingerprint: fingerprint });
    localStorage.setItem('fatecweek_token', data.token);
    localStorage.setItem('fatecweek_user', JSON.stringify(data.user));
    setUser(data.user);
    return data;
  };

  const register = async (formData) => {
    const { data } = await api.post('/auth/register', formData);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('fatecweek_token');
    localStorage.removeItem('fatecweek_user');
    setUser(null);
  };

  const refreshUser = async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data);
    } catch { /* ignore */ }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser, isAdmin: user?.role === 'admin' }}>
      {children}
    </AuthContext.Provider>
  );
};
