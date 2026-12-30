import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [careers, setCareers] = useState([]);
  const [studentState, setStudentState] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadCareers = useCallback(async () => {
    try {
      const data = await apiRequest('/api/careers');
      setCareers(data.careers || []);
    } catch {
      // ignore if backend starting up
    }
  }, []);

  const refreshState = useCallback(async () => {
    const currentToken = getStoredToken();
    if (!currentToken) {
      setStudentState(null);
      setInitializing(false);
      return null;
    }
    try {
      const data = await apiRequest('/api/dashboard');
      setStudentState(data);
      return data;
    } catch (err) {
      if (err.status === 401) {
        setStoredToken('');
        setToken('');
        setStudentState(null);
      }
      return null;
    } finally {
      setInitializing(false);
    }
  }, []);

  useEffect(() => {
    loadCareers();
    refreshState();
  }, [loadCareers, refreshState]);

  const applySyncedState = useCallback((partialOrFullState) => {
    if (!partialOrFullState) return;
    setStudentState((prev) => ({
      ...(prev || {}),
      ...partialOrFullState,
    }));
  }, []);

  const login = useCallback(
    async (email, password) => {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      setStoredToken(res.token);
      setToken(res.token);
      await refreshState();
      showToast(`Welcome back, ${res.user.name}!`);
      return res;
    },
    [refreshState, showToast]
  );

  const register = useCallback(
    async (payload) => {
      const res = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: payload,
      });
      setStoredToken(res.token);
      setToken(res.token);
      await refreshState();
      showToast(`Account created! Welcome to Skill Nova, ${res.user.name}.`);
      return res;
    },
    [refreshState, showToast]
  );

  const loginDemo = useCallback(
    async (reset = false) => {
      const res = await apiRequest('/api/auth/demo', {
        method: 'POST',
        body: { reset },
      });
      setStoredToken(res.token);
      setToken(res.token);
      await refreshState();
      showToast(reset ? 'Demo workspace reset to fresh sample state.' : 'Signed in as Demo Student (Aarav Sharma).');
      return res;
    },
    [refreshState, showToast]
  );

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await apiRequest('/api/auth/logout', { method: 'POST' });
      }
    } catch {
      // always clear local session
    } finally {
      setStoredToken('');
      setToken('');
      setStudentState(null);
      showToast('Signed out securely.', 'info');
    }
  }, [showToast]);

  return (
    <AuthContext.Provider
      value={{
        token,
        isAuthenticated: Boolean(token && studentState?.user),
        initializing,
        careers,
        studentState,
        applySyncedState,
        refreshState,
        login,
        register,
        loginDemo,
        logout,
        toasts,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
