export type Role =
  | 'TRAINING_ADMIN'
  | 'INSTRUCTOR'
  | 'STUDENT'
  | 'TRAINING_MANAGER';

export interface CurrentUser {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: Role;
  active: boolean;
  instructorId: number | null;
  studentId: number | null;
}

export interface LoginRequest {
  identifier: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: CurrentUser;
}
