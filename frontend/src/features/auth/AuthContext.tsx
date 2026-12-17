import * as React from 'react';
import { createApiClient } from '@/lib/api-client';
import type { CurrentUser, LoginRequest } from '@/types/auth';
import { createAuthApi, type AuthApi } from './auth-api';
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
  subscribeTokenCleared,
} from './auth-storage';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface AuthContextValue {
  status: AuthStatus;
  user: CurrentUser | null;
  login: (credentials: LoginRequest) => Promise<CurrentUser>;
  logout: () => void;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export interface AuthProviderProps {
  children: React.ReactNode;
  authApi?: AuthApi;
}

export function AuthProvider({ children, authApi: injectedAuthApi }: AuthProviderProps) {
  const [status, setStatus] = React.useState<AuthStatus>(() =>
    getStoredToken() ? 'loading' : 'unauthenticated',
  );
  const [user, setUser] = React.useState<CurrentUser | null>(null);

  const logout = React.useCallback(() => {
    clearStoredToken();
    setUser(null);
    setStatus('unauthenticated');
  }, []);

  const authApi = React.useMemo(() => {
    if (injectedAuthApi) {
      return injectedAuthApi;
    }
    const client = createApiClient({
      baseUrl: '/api/v1',
      getToken: getStoredToken,
      onUnauthorized: logout,
    });
    return createAuthApi(client);
  }, [injectedAuthApi, logout]);

  React.useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setStatus('unauthenticated');
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    authApi
      .getCurrentUser(controller.signal)
      .then((currentUser) => {
        if (cancelled) return;
        setUser(currentUser);
        setStatus('authenticated');
      })
      .catch(() => {
        if (cancelled || controller.signal.aborted) return;
        logout();
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [authApi, logout]);

  React.useEffect(() => subscribeTokenCleared(logout), [logout]);

  const login = React.useCallback(
    async (credentials: LoginRequest): Promise<CurrentUser> => {
      const response = await authApi.login(credentials);
      setStoredToken(response.accessToken);
      setUser(response.user);
      setStatus('authenticated');
      return response.user;
    },
    [authApi],
  );

  const value = React.useMemo<AuthContextValue>(
    () => ({ status, user, login, logout }),
    [status, user, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
