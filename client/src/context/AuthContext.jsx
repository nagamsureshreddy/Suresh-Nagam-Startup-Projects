import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import axios from 'axios';

const TOKEN_KEY = 'qrunch_owner_token';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem(TOKEN_KEY));

  useEffect(() => {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
      axios.defaults.headers.common.Authorization = `Bearer ${token}`;
    } else {
      localStorage.removeItem(TOKEN_KEY);
      delete axios.defaults.headers.common.Authorization;
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      setProfile(null);
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await axios.get('/api/auth/me');
        if (!cancelled) {
          setProfile(res.data.profile);
        }
      } catch {
        if (!cancelled) {
          setToken('');
          setProfile(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token]);

  const login = useCallback((newToken, userProfile) => {
    setToken(newToken);
    setProfile(userProfile);
    setLoading(false);
  }, []);

  const logout = useCallback(() => {
    setToken('');
    setProfile(null);
  }, []);

  /** Apply PATCH /auth/profile (or similar) response: optional new JWT + profile */
  const applyAuthPayload = useCallback((data) => {
    if (data?.token) setToken(data.token);
    if (data?.profile) setProfile(data.profile);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!token) return null;
    const res = await axios.get('/api/auth/me');
    setProfile(res.data.profile);
    return res.data.profile;
  }, [token]);

  const value = useMemo(
    () => ({
      token,
      profile,
      loading,
      isAuthenticated: !!profile,
      login,
      logout,
      applyAuthPayload,
      refreshProfile
    }),
    [token, profile, loading, login, logout, applyAuthPayload, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
