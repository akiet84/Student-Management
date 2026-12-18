import type { CurrentUser, Role } from '@/types/auth';

export interface UserAccount extends CurrentUser {
  createdAt: string;
  updatedAt: string;
}

export interface UserListFilter {
  role?: Role | 'ALL';
  active?: boolean | 'ALL';
  search?: string;
}

export interface CreateUserInput {
  username: string;
  email: string;
  fullName: string;
  password: string;
  role: Role;
  active: boolean;
}

export interface UpdateUserInput {
  email: string;
  fullName: string;
  active: boolean;
  password?: string;
}
