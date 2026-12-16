import { useCallback, useEffect, useState } from 'react';
import { getCurrentUser, loginWithCodeforces, logoutUser } from '../api/auth';
import { AuthContext } from './auth-context';

const AUTH_ERROR_MESSAGES = {
  session_expired: 'Your Codeforces login session expired. Please try again.',
  codeforces_auth_failed: 'Codeforces authentication failed. Please try again.',
};

function consumeAuthErrorFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const errorCode = params.get('auth_error');
  if (!errorCode) return null;

  params.delete('auth_error');
  const nextQuery = params.toString();
  const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
  window.history.replaceState({}, '', nextUrl);

  return AUTH_ERROR_MESSAGES[errorCode] || 'Authentication failed. Please try again.';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(() => consumeAuthErrorFromUrl());

  const refreshUser = useCallback(async () => {
    setError(null);
    try {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      return currentUser;
    } catch (err) {
      setError(err.message || 'Unable to verify session');
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Unable to verify session');
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const logout = useCallback(async () => {
    setError(null);
    try {
      await logoutUser();
      setUser(null);
    } catch (err) {
      setError(err.message || 'Failed to log out');
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        clearError,
        loginWithCodeforces,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
