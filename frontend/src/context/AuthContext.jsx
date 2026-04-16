import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api';

const TOKEN_KEY = 'token';
const USER_KEY = 'user';
const PENDING_FACE_ENROLLMENT_KEY = 'pending_face_enrollment';

const AuthContext = createContext(undefined);

const parseStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
  } catch {
    return null;
  }
};

const readPendingEnrollment = () => localStorage.getItem(PENDING_FACE_ENROLLMENT_KEY) === '1';

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(() => parseStoredUser());
  const [pendingFaceEnrollment, setPendingFaceEnrollment] = useState(() => readPendingEnrollment());
  const [authLoading, setAuthLoading] = useState(false);

  const setAuthSession = useCallback((payload = {}) => {
    const nextToken = payload.token || payload.access_token || null;
    const nextUser = payload.user || null;

    if (nextToken) {
      localStorage.setItem(TOKEN_KEY, nextToken);
      setToken(nextToken);
    }

    if (nextUser) {
      localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
      setUser(nextUser);
    }

    if (Object.prototype.hasOwnProperty.call(payload, 'pending_face_enrollment')) {
      if (payload.pending_face_enrollment) {
        localStorage.setItem(PENDING_FACE_ENROLLMENT_KEY, '1');
        setPendingFaceEnrollment(true);
      } else {
        localStorage.removeItem(PENDING_FACE_ENROLLMENT_KEY);
        setPendingFaceEnrollment(false);
      }
    }
  }, []);

  const clearAuthSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(PENDING_FACE_ENROLLMENT_KEY);

    setToken(null);
    setUser(null);
    setPendingFaceEnrollment(false);
  }, []);

  const markPendingFaceEnrollment = useCallback(() => {
    localStorage.setItem(PENDING_FACE_ENROLLMENT_KEY, '1');
    setPendingFaceEnrollment(true);
  }, []);

  const clearPendingFaceEnrollment = useCallback(() => {
    localStorage.removeItem(PENDING_FACE_ENROLLMENT_KEY);
    setPendingFaceEnrollment(false);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      return null;
    }

    setAuthLoading(true);

    try {
      const response = await api.get('/user');
      const nextUser = response?.data?.user || response?.data;

      if (!nextUser) {
        clearAuthSession();
        return null;
      }

      localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
      setUser(nextUser);

      return nextUser;
    } catch {
      clearAuthSession();
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, [clearAuthSession]);

  useEffect(() => {
    const onStorage = (event) => {
      if (!event.key || [TOKEN_KEY, USER_KEY, PENDING_FACE_ENROLLMENT_KEY].includes(event.key)) {
        setToken(localStorage.getItem(TOKEN_KEY));
        setUser(parseStoredUser());
        setPendingFaceEnrollment(readPendingEnrollment());
      }
    };

    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user),
      pendingFaceEnrollment,
      authLoading,
      setAuthSession,
      clearAuthSession,
      refreshUser,
      markPendingFaceEnrollment,
      clearPendingFaceEnrollment,
    }),
    [
      token,
      user,
      pendingFaceEnrollment,
      authLoading,
      setAuthSession,
      clearAuthSession,
      refreshUser,
      markPendingFaceEnrollment,
      clearPendingFaceEnrollment,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
};

export default AuthContext;
