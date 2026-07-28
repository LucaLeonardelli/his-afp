export type UserRole = 'DOC' | 'INF' | 'AMM';

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  DOC: 'Medico',
  INF: 'Infermiere',
  AMM: 'Amministrativo',
};

export interface User {
  id: number;
  username: string;
  role: UserRole;
  isActive: boolean;
}

export interface CreateUserDTO {
  username: string;
  password: string;
  role: UserRole;
}

export interface CheckUsernameRes {
  available: boolean;
}

export interface EditRoleDTO {
  role: UserRole;
}