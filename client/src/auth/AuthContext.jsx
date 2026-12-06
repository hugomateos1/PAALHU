// Who is logged in, for the whole app (useContext).
//
//   const { user, checking, login, signup, logout } = useAuth();
//   user      { id, name, email, role } or null
//   checking  true while a saved token is being checked with GET /api/auth/me at start-up
//
// The token lives in localStorage (see api.js): a reload asks /api/auth/me who it belongs to.
// The role shown here only decides what the page OFFERS (links, buttons). What a user may really do
// is decided by the API on every request, so editing this state in the browser gains nothing.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest, clearToken, getToken, saveToken, setSessionExpiredHandler } from '../api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // Only "checking" if there is a saved token to check.
  const [checking, setChecking] = useState(() => getToken() !== null);

  useEffect(() => {
    // An expired token anywhere in the app: forget the user, so the pages show "log in" again.
    setSessionExpiredHandler(() => setUser(null));
    if (getToken() === null) return;
    apiRequest('GET', '/auth/me').then(result => {
      if (result.ok) setUser(result.data);
      setChecking(false);
    });
  }, []);

  // Login and sign-up answer { token, user } in the same way.
  const startSession = useCallback(result => {
    if (result.ok) {
      saveToken(result.data.token);
      setUser(result.data.user);
    }
    return result;
  }, []);

  const value = useMemo(() => ({
    user,
    checking,
    login: async (email, password) => startSession(await apiRequest('POST', '/auth/login', { email, password })),
    signup: async fields => startSession(await apiRequest('POST', '/auth/signup', fields)),
    logout: () => {
      clearToken();
      setUser(null);
    },
  }), [user, checking, startSession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// oxlint-disable-next-line react/only-export-components -- the hook belongs with its provider
export function useAuth() {
  return useContext(AuthContext);
}
