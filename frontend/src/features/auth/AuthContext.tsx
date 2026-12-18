import * as React from 'react';
import { ApiError, createApiClient } from '@/lib/api-client';
import type { CurrentUser, LoginRequest } from '@/types/auth';
import { createAuthApi, type AuthApi } from './auth-api';
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
  subscribeTokenCleared,
} from './auth-storage';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated' | 'error';

export interface AuthContextValue {
  status: AuthStatus;
  user: CurrentUser | null;
  errorMessage: string | null;
  login: (credentials: LoginRequest) => Promise<CurrentUser>;
  logout: () => void;
  retryAuth: () => void;
  syncCurrentUser: (
    updated: Pick<CurrentUser, 'id' | 'email' | 'fullName' | 'active'>,
  ) => void;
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
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [retryNonce, setRetryNonce] = React.useState(0);

  const logout = React.useCallback(() => {
    clearStoredToken();
    setUser(null);
    setErrorMessage(null);
    setStatus('unauthenticated');
  }, []);

  const retryAuth = React.useCallback(() => {
    if (!getStoredToken()) {
      logout();
      return;
    }
    setErrorMessage(null);
    setStatus('loading');
    setRetryNonce((prev) => prev + 1);
  }, [logout]);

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
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    authApi
      .getCurrentUser(controller.signal)
      .then((currentUser) => {
        if (cancelled) return;
        setUser(currentUser);
        setErrorMessage(null);
        setStatus('authenticated');
      })
      .catch((err: unknown) => {
        if (cancelled || controller.signal.aborted) return;
        if (err instanceof ApiError && err.status === 401) {
          logout();
          return;
        }
        setUser(null);
        setErrorMessage(
          err instanceof ApiError
            ? err.message
            : 'Không thể kết nối tới máy chủ. Vui lòng thử lại.',
        );
        setStatus('error');
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [authApi, logout, retryNonce]);

  React.useEffect(() => subscribeTokenCleared(logout), [logout]);

  const login = React.useCallback(
    async (credentials: LoginRequest): Promise<CurrentUser> => {
      const response = await authApi.login(credentials);
      setStoredToken(response.accessToken);
      setUser(response.user);
      setErrorMessage(null);
      setStatus('authenticated');
      return response.user;
    },
    [authApi],
  );

  const syncCurrentUser = React.useCallback(
    (updated: Pick<CurrentUser, 'id' | 'email' | 'fullName' | 'active'>) => {
      setUser((prev) =>
        prev && prev.id === updated.id
          ? {
              ...prev,
              email: updated.email,
              fullName: updated.fullName,
              active: updated.active,
            }
          : prev,
      );
    },
    [],
  );

  const value = React.useMemo<AuthContextValue>(
    () => ({ status, user, errorMessage, login, logout, retryAuth, syncCurrentUser }),
    [status, user, errorMessage, login, logout, retryAuth, syncCurrentUser],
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
