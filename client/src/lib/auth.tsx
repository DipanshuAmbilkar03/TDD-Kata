import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { User } from '@/types';
import {
  clearAccessToken,
  loginRequest,
  logoutRequest,
  refreshSession,
  registerRequest,
} from './api';

type AuthStatus = 'loading' | 'guest' | 'authenticated';

interface AuthContextValue {
  user: User | null;
  status: AuthStatus;
  isAdmin: boolean;
  login: (input: { email: string; password: string }) => Promise<User>;
  register: (input: { name: string; email: string; password: string }) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const queryClient = useQueryClient();

  useEffect(() => {
    let active = true;

    refreshSession()
      .then((session) => {
        if (!active) return;
        if (session) {
          setUser(session.user);
          setStatus('authenticated');
        } else {
          setStatus('guest');
        }
      })
      .catch(() => {
        if (active) setStatus('guest');
      });

    const handleExpired = () => {
      setUser(null);
      setStatus('guest');
      clearAccessToken();
      queryClient.clear();
    };
    window.addEventListener('admitone:session-expired', handleExpired);

    return () => {
      active = false;
      window.removeEventListener('admitone:session-expired', handleExpired);
    };
  }, [queryClient]);

  const login = useCallback(
    async (input: { email: string; password: string }) => {
      const session = await loginRequest(input);
      queryClient.clear();
      setUser(session.user);
      setStatus('authenticated');
      return session.user;
    },
    [queryClient],
  );

  const register = useCallback(
    async (input: { name: string; email: string; password: string }) => {
      const session = await registerRequest(input);
      queryClient.clear();
      setUser(session.user);
      setStatus('authenticated');
      return session.user;
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      clearAccessToken();
      setUser(null);
      setStatus('guest');
      queryClient.clear();
    }
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
    }),
    [user, status, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
