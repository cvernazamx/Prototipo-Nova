export type Role = 'ADMINISTRADOR' | 'OPERARIO';

export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
  role: Role;
}
