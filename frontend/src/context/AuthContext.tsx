import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User, UserRole } from '../types';
import apiClient from '../api/client';

interface AuthContextType {
  user: User | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  token: string | null;
  login: (tokens: { access: string; refresh: string }, user: User) => void;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('dispensarycare_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('dispensarycare_access_token');
  });

  const role = user?.role || null;
  const isAuthenticated = !!token && !!user;

  const login = (tokens: { access: string; refresh: string }, userData: User) => {
    localStorage.setItem('dispensarycare_access_token', tokens.access);
    localStorage.setItem('dispensarycare_refresh_token', tokens.refresh);
    localStorage.setItem('dispensarycare_user', JSON.stringify(userData));
    setToken(tokens.access);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('dispensarycare_access_token');
    localStorage.removeItem('dispensarycare_refresh_token');
    localStorage.removeItem('dispensarycare_user');
    setToken(null);
    setUser(null);
  };

  const refreshProfile = async () => {
    if (!token) return;
    try {
      const res = await apiClient.get<User>('/auth/profile/');
      const updatedUser = {
        ...user,
        ...res.data,
      };
      localStorage.setItem('dispensarycare_user', JSON.stringify(updatedUser));
      setUser(updatedUser);
    } catch (err) {
      console.error('Failed to refresh user profile:', err);
    }
  };

  useEffect(() => {
    const handleLogoutEvent = () => {
      logout();
    };
    window.addEventListener('dispensarycare_auth_logout', handleLogoutEvent);
    return () => window.removeEventListener('dispensarycare_auth_logout', handleLogoutEvent);
  }, []);

  useEffect(() => {
    if (token) {
      refreshProfile();
    }
  }, [token]);

  return (
    <AuthContext.Provider value={{ user, role, isAuthenticated, token, login, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
