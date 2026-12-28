import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, clearSession, getSavedUser, getToken, setSession } from '../api.js';

// Auth state ek jagah: user, role, notifications, login/logout.
// Role helpers bhi yahin hain taake sidebar aur route guards ek hi logic use karein.

const AuthContext = createContext(null);

export function normalizeRole(role) {
  const value = String(role || '').toLowerCase();
  if (value === 'owner') return 'restaurant';
  return value;
}

export function roleLabel(role) {
  const labels = {
    customer: 'Customer',
    restaurant: 'Restaurant Owner',
    rider: 'Delivery Rider',
    admin: 'Super Admin',
  };
  return labels[normalizeRole(role)] || role || 'User';
}

export function roleHome(user) {
  const role = normalizeRole(user?.role);
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'restaurant') return '/owner/dashboard';
  if (role === 'rider') return '/rider/deliveries';
  return '/home';
}

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(() => (getToken() ? getSavedUser() : null));
  const [notifications, setNotifications] = useState([]);

  const setUser = useCallback((nextUser) => {
    setUserState(nextUser);
    if (nextUser) setSession(null, nextUser);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUserState(null);
    setNotifications([]);
  }, []);

  const refreshNotifications = useCallback(async () => {
    try {
      const data = await api.notifications();
      setNotifications(data.notifications || []);
    } catch {
      setNotifications([]);
    }
  }, []);

  useEffect(() => {
    if (!user?.email) return;
    api
      .me()
      .then((freshUser) => {
        if (freshUser && freshUser.role) setUser(freshUser);
      })
      .catch(() => {});
    refreshNotifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.email]);

  const value = {
    user,
    role: normalizeRole(user?.role),
    notifications,
    setUser,
    logout,
    refreshNotifications,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth AuthProvider ke andar hi chalega');
  return context;
}
