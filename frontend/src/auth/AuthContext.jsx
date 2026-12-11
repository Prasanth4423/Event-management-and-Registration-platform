// Auth state shared across the app via React context.
// Token + organisation are persisted in localStorage so a page
// refresh keeps the user logged in.
import { createContext, useContext, useState } from 'react';
import api from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [organization, setOrganization] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('organization'));
    } catch {
      return null;
    }
  });

  // Save token + org after a successful login/register response.
  function saveAuth(authData) {
    localStorage.setItem('token', authData.token);
    localStorage.setItem('organization', JSON.stringify(authData.organization));
    setToken(authData.token);
    setOrganization(authData.organization);
  }

  async function login(email, password) {
    const { data } = await api.post('/auth/login/', { email, password });
    saveAuth(data);
    return data;
  }

  async function register(payload) {
    const { data } = await api.post('/auth/register/', payload);
    saveAuth(data);
    return data;
  }

  async function logout() {
    try {
      await api.post('/auth/logout/');
    } catch {
      // Even if the server call fails, log out locally.
    }
    localStorage.removeItem('token');
    localStorage.removeItem('organization');
    setToken(null);
    setOrganization(null);
  }

  const value = {
    token,
    organization,
    isAuthenticated: Boolean(token),
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
