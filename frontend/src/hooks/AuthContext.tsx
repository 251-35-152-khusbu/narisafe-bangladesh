import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiGet, apiPost } from '../services/api';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: 'user' | 'admin';
  isActive: boolean;
  createdAt?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (fullName: string, email: string, password: string) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('narisafe_token');
    if (!token) {
      setLoading(false);
      return;
    }

    apiGet<AuthUser>('/auth/me')
      .then((profile) => setUser(profile))
      .catch(() => {
        localStorage.removeItem('narisafe_token');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(email: string, password: string) {
    const res = await apiPost<{ user: AuthUser; token: string }>('/auth/login', {
      email,
      password,
    });
    localStorage.setItem('narisafe_token', res.token);
    setUser(res.user);
    return res.user;
  }

  async function register(fullName: string, email: string, password: string) {
    const res = await apiPost<{ user: AuthUser; token: string }>('/auth/register', {
      fullName,
      email,
      password,
    });
    localStorage.setItem('narisafe_token', res.token);
    setUser(res.user);
    return res.user;
  }

  function logout() {
    apiPost('/auth/logout', {}).catch(() => {});
    localStorage.removeItem('narisafe_token');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
