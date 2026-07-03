import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TallerConfig } from './domain/entities/taller-config.entity';
import { Usuario } from './domain/entities/usuario.entity';
import { IamController } from './presentation/iam.controller';
import { IamService } from './application/services/iam.service';
import { HashingService } from './application/services/hashing.service';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtStrategy } from './infrastructure/authentication/strategies/jwt.strategy';
import { EmailService } from './application/services/email.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([TallerConfig, Usuario]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: '7d' },
      }),
    }),
  ],
  controllers: [IamController],
  providers: [IamService, HashingService, JwtStrategy, EmailService],
  exports: [IamService, JwtModule],
})
export class IamModule {}
