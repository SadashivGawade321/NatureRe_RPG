import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiFetch, getAuthToken, setAuthToken } from '../services/api';
import { getOfflineCache, saveOfflineCache } from '../services/offlineDb';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const hydrateSession = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const data = await apiFetch('/auth/me');
      setUser(data.user);
      await saveOfflineCache('currentUser', data.user);
    } catch (err) {
      if (!navigator.onLine) {
        const cached = await getOfflineCache('currentUser');
        if (cached?.value) {
          setUser(cached.value);
          setLoading(false);
          return;
        }
      }
      setAuthToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrateSession();
  }, [hydrateSession]);

  const login = async (email, password) => {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(data.token);
    setUser(data.user);
    await saveOfflineCache('currentUser', data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      if (getAuthToken() && navigator.onLine) {
        await apiFetch('/auth/logout', { method: 'POST' });
      }
    } catch {
      // Ignore logout network error
    } finally {
      setAuthToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser: hydrateSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
