import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { DataSource } from 'typeorm';
import { HashingService } from './hashing.service';
import { LoginDto } from '../../dto/login.dto';
import { RefreshTokenDto } from '../../dto/refresh-token.dto';
import { Usuario } from '../../domain/entities/usuario.entity';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ActiveUserData } from '../../interfaces/active-user-data.interface';
import { ForgotPasswordDto } from '../../dto/forgot-password.dto';
import { ResetPasswordDto } from '../../dto/reset-password.dto';
import { EmailService } from './email.service';

interface EnvConfig {
  JWT_SECRET: string;
  FRONTEND_URL: string;
}

@Injectable()
export class IamService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly hashingService: HashingService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<EnvConfig>,
    private readonly emailService: EmailService,
  ) {}

  async checkUsernameAvailability(
    username: string,
  ): Promise<{ available: boolean }> {
    const existing = await this.dataSource.manager.findOne(Usuario, {
      where: { nombre_usuario: username },
    });
    return { available: !existing };
  }

  async login(loginDto: LoginDto) {
    const { identifier, password } = loginDto;

    const isEmail = identifier.includes('@');
    const user = await this.dataSource.manager.findOne(Usuario, {
      where: isEmail ? { correo: identifier } : { nombre_usuario: identifier },
      select: [
        'id',
        'contrasena',
        'rol',
        'activo',
        'nombre_completo',
        'correo',
        'ultimo_inicio_sesion',
      ],
    });

    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const isPasswordMatch = await this.hashingService.compare(
      password,
      user.contrasena,
    );
    if (!isPasswordMatch) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (!user.activo) {
      throw new UnauthorizedException('Tu cuenta está desactivada');
    }

    const mustChangePassword = !user.ultimo_inicio_sesion;
    return this.generateTokens(user, mustChangePassword);
  }

  async refreshTokens(refreshTokenDto: RefreshTokenDto) {
    try {
      const { refreshToken } = refreshTokenDto;
      const payload = await this.jwtService.verifyAsync<{ sub: string }>(
        refreshToken,
        {
          secret: this.configService.getOrThrow<string>('JWT_SECRET'),
        },
      );

      const user = await this.dataSource.manager.findOne(Usuario, {
        where: { id: payload.sub },
      });

      if (!user || !user.currentRefreshToken) {
        throw new UnauthorizedException('Acceso denegado');
      }

      const isRefreshTokenValid = await this.hashingService.compare(
        refreshToken,
        user.currentRefreshToken,
      );

      if (!isRefreshTokenValid) {
        throw new UnauthorizedException('Acceso denegado');
      }

      return this.generateTokens(user);
    } catch {
      throw new UnauthorizedException('Token inválido o expirado');
    }
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<{ message: string }> {
    const user = await this.dataSource.manager.findOne(Usuario, {
      where: { correo: dto.email },
    });

    if (!user) {
      return {
        message: 'Si el email está registrado recibirás un correo en breve.',
      };
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto
      .createHash('sha256')
      .update(rawToken)
      .digest('hex');

    user.passwordResetToken = hashedToken;
    user.passwordResetExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await this.dataSource.manager.save(user);

    const frontendUrl = this.configService.getOrThrow<string>('FRONTEND_URL');
    const resetUrl = `${frontendUrl}/reset-password?token=${rawToken}`;

    await this.emailService.sendPasswordResetEmail(
      user.correo,
      user.nombre_completo,
      resetUrl,
    );

    return {
      message: 'Si el email está registrado recibirás un correo en breve.',
    };
  }

  async changePassword(
    userId: string,
    dto: { contrasena_actual: string; nueva_contrasena: string },
  ): Promise<{ message: string }> {
    const user = await this.dataSource.manager
      .createQueryBuilder(Usuario, 'user')
      .addSelect('user.contrasena')
      .where('user.id = :id', { id: userId })
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Usuario no encontrado');
    }

    if (dto.contrasena_actual === dto.nueva_contrasena) {
      throw new BadRequestException(
        'La nueva contraseña no puede ser igual a la actual',
      );
    }

    const isMatch = await this.hashingService.compare(
      dto.contrasena_actual,
      user.contrasena,
    );
    if (!isMatch) {
      throw new UnauthorizedException('La contraseña actual es incorrecta');
    }

    user.contrasena = await this.hashingService.hash(dto.nueva_contrasena);
    await this.dataSource.manager.save(user);

    return { message: 'Contraseña actualizada correctamente.' };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const hashedToken = crypto
      .createHash('sha256')
      .update(dto.token)
      .digest('hex');

    const user = await this.dataSource.manager
      .createQueryBuilder(Usuario, 'user')
      .addSelect('user.passwordResetToken')
      .addSelect('user.contrasena')
      .where('user.passwordResetToken = :token', { token: hashedToken })
      .andWhere('user.passwordResetExpiresAt > :now', { now: new Date() })
      .getOne();

    if (!user) {
      throw new BadRequestException('El token es inválido o ya expiró.');
    }

    user.contrasena = await this.hashingService.hash(dto.password);
    user.passwordResetToken = undefined;
    user.passwordResetExpiresAt = undefined;
    user.currentRefreshToken = undefined;
    await this.dataSource.manager.save(user);

    return {
      message: 'Contraseña actualizada correctamente. Ya podés iniciar sesión.',
    };
  }

  private async generateTokens(user: Usuario, mustChangePassword = false) {
    const payload: ActiveUserData = {
      sub: user.id,
      correo: user.correo,
      nombre_completo: user.nombre_completo,
      rol: user.rol,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload),
      this.jwtService.signAsync(payload, {
        secret: this.configService.getOrThrow<string>('JWT_SECRET'),
        expiresIn: '30d',
      }),
    ]);

    user.currentRefreshToken = await this.hashingService.hash(refreshToken);
    user.ultimo_inicio_sesion = new Date();
    await this.dataSource.manager.save(user);

    return {
      accessToken,
      refreshToken,
      mustChangePassword,
      user: {
        id: user.id,
        correo: user.correo,
        rol: user.rol,
        nombre_completo: user.nombre_completo,
      },
    };
  }
}
