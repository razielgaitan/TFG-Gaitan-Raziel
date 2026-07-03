import {
  Body,
  Controller,
  Post,
  HttpCode,
  HttpStatus,
  UseGuards,
  Get,
  Param,
} from '@nestjs/common';
import { IamService } from '../application/services/iam.service';
import { LoginDto } from '../dto/login.dto';
import { RefreshTokenDto } from '../dto/refresh-token.dto';
import { ForgotPasswordDto } from '../dto/forgot-password.dto';
import { ResetPasswordDto } from '../dto/reset-password.dto';
import { ChangePasswordDto } from '../dto/change-password.dto';
import { AuthGuard } from '@nestjs/passport';
import { ActiveUser } from '../infrastructure/authentication/decorators/active-user.decorator';
import type { ActiveUserData } from '../interfaces/active-user-data.interface';

@Controller('auth')
export class IamController {
  constructor(private readonly iamService: IamService) {}

  @Get('check-username/:username')
  async checkUsername(@Param('username') username: string) {
    return this.iamService.checkUsernameAvailability(username);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() loginDto: LoginDto) {
    return this.iamService.login(loginDto);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refreshTokens(@Body() refreshTokenDto: RefreshTokenDto) {
    return this.iamService.refreshTokens(refreshTokenDto);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.iamService.forgotPassword(dto);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.iamService.resetPassword(dto);
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'))
  changePassword(
    @ActiveUser() user: ActiveUserData,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.iamService.changePassword(user.sub, dto);
  }

  @Get('me')
  @UseGuards(AuthGuard('jwt'))
  getProfile(@ActiveUser() user: ActiveUserData) {
    return {
      message: '¡Estás autenticado!',
      userData: user,
    };
  }
}
