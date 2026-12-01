import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { AuthUser, Role } from '../interfaces/auth-user.interface';

interface NovaJwtPayload {
  sub: string;
  username: string;
  fullName: string;
  role: Role;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const header = request.headers.authorization;
    const [scheme, token] = header?.split(' ') ?? [];

    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Falta el token de sesión. Inicia sesión nuevamente.');
    }

    try {
      const payload = await this.jwtService.verifyAsync<NovaJwtPayload>(token);
      request.user = {
        id: payload.sub,
        username: payload.username,
        fullName: payload.fullName,
        role: payload.role,
      };
      return true;
    } catch {
      throw new UnauthorizedException('La sesión expiró o el token no es válido.');
    }
  }
}
