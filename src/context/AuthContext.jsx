import { createContext, useContext, useState, useCallback } from 'react';

const AuthContext = createContext(null);

function parseJwt(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [state, setState] = useState(() => {
    const token = localStorage.getItem('bc360_token');
    const user  = JSON.parse(localStorage.getItem('bc360_user') || 'null');
    // Discard stale/corrupted session that is missing a valid role
    if (user && !user.role) {
      localStorage.removeItem('bc360_token');
      localStorage.removeItem('bc360_user');
      return { token: null, user: null };
    }
    return { token, user };
  });

  const login = useCallback((loginResponse) => {
    const { token, email, role, userId } = loginResponse;
    const payload = parseJwt(token) || {};
    const user = {
      id:       userId ?? payload.userId ?? payload.sub,
      email:    email  ?? payload.email  ?? payload.sub,
      role:     role   ?? (Array.isArray(payload.roles) ? payload.roles[0] : payload.role),
      name:     payload.name ?? email ?? 'User',
      branchId: payload.branchId ?? null,
    };
    localStorage.setItem('bc360_token', token);
    localStorage.setItem('bc360_user',  JSON.stringify(user));
    setState({ token, user });
    return user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('bc360_token');
    localStorage.removeItem('bc360_user');
    setState({ token: null, user: null });
  }, []);

  /**
   * Merge `partial` into the current user and persist. Used to enrich the
   * session with profile data fetched after login — e.g. customer's full name
   * which isn't in the JWT.
   */
  const updateUser = useCallback((partial) => {
    setState(s => {
      if (!s.user) return s;
      const merged = { ...s.user, ...partial };
      localStorage.setItem('bc360_user', JSON.stringify(merged));
      return { ...s, user: merged };
    });
  }, []);

  return (
    <AuthContext.Provider value={{ token: state.token, user: state.user, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
