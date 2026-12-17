import { createApiClient } from '@/lib/api-client';
import type { CurrentUser, LoginRequest, LoginResponse } from '@/types/auth';

export interface AuthApi {
  login(credentials: LoginRequest): Promise<LoginResponse>;
  getCurrentUser(signal?: AbortSignal): Promise<CurrentUser>;
}

export function createAuthApi(client: ReturnType<typeof createApiClient>): AuthApi {
  return {
    login: (credentials) =>
      client.post<LoginResponse>('/auth/login', credentials, { skipUnauthorizedHook: true }),
    getCurrentUser: (signal) => client.get<CurrentUser>('/auth/me', { signal }),
  };
}
