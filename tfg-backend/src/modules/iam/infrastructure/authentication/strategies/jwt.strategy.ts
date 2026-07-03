import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UserRole } from 'src/modules/iam/domain/enums/user-role.enum';

export interface JwtPayload {
  sub: string;
  correo: string;
  nombre_completo: string;
  rol: UserRole;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET') || 'secret',
    });
  }

  validate(payload: JwtPayload) {
    return {
      sub: payload.sub,
      correo: payload.correo,
      nombre_completo: payload.nombre_completo,
      rol: payload.rol,
    };
  }
}
