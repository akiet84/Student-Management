import { createApiClient } from '@/lib/api-client';
import type {
  CreateUserInput,
  UpdateUserInput,
  UserAccount,
  UserListFilter,
} from '@/types/user';

export interface UsersApi {
  listUsers(filter?: UserListFilter, signal?: AbortSignal): Promise<UserAccount[]>;
  createUser(payload: CreateUserInput): Promise<UserAccount>;
  updateUser(id: number, payload: UpdateUserInput): Promise<UserAccount>;
}

export function createUsersApi(client: ReturnType<typeof createApiClient>): UsersApi {
  return {
    listUsers: (filter, signal) => {
      const params = new URLSearchParams();
      if (filter?.role && filter.role !== 'ALL') {
        params.set('role', filter.role);
      }
      if (typeof filter?.active === 'boolean') {
        params.set('active', String(filter.active));
      }
      const trimmedSearch = filter?.search?.trim();
      if (trimmedSearch) {
        params.set('search', trimmedSearch);
      }
      const queryString = params.toString();
      const path = queryString ? `/users?${queryString}` : '/users';
      return client.get<UserAccount[]>(path, { signal });
    },
    createUser: (payload) => client.post<UserAccount>('/users', payload),
    updateUser: (id, payload) => client.put<UserAccount>(`/users/${id}`, payload),
  };
}
