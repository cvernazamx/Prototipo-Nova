import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { DatabaseService } from '../database/database.service';
import { AuthUser, Role } from '../common/interfaces/auth-user.interface';

interface UserRow {
  id: string;
  username: string;
  password_hash: string;
  full_name: string;
  role: Role;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DatabaseService,
    private readonly jwtService: JwtService,
  ) {}

  async login(username: string, password: string) {
    const result = await this.db.query<UserRow>(
      'SELECT id, username, password_hash, full_name, role FROM users WHERE username = $1',
      [username.toLowerCase().trim()],
    );
    const row = result.rows[0];
    const passwordMatches = row ? await bcrypt.compare(password, row.password_hash) : false;

    if (!row || !passwordMatches) {
      throw new UnauthorizedException('Usuario o contraseña incorrectos.');
    }

    const user: AuthUser = {
      id: row.id,
      username: row.username,
      fullName: row.full_name,
      role: row.role,
    };

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
    });

    return { accessToken, user };
  }

  async getProfile(id: string): Promise<AuthUser> {
    const result = await this.db.query<Omit<UserRow, 'password_hash'>>(
      'SELECT id, username, full_name, role FROM users WHERE id = $1',
      [id],
    );
    const row = result.rows[0];
    if (!row) throw new UnauthorizedException('El usuario de la sesión ya no existe.');

    return { id: row.id, username: row.username, fullName: row.full_name, role: row.role };
  }
}
