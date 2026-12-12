import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { PendingEmailVerificationView } from '../../application/results/pending-email-verification-view.js';
import { UserView } from '../../application/results/user-view.js';
import { GetCurrentUserUseCase } from '../../application/use-cases/get-current-user.use-case.js';
import { LoginUseCase } from '../../application/use-cases/login.use-case.js';
import { LogoutUseCase } from '../../application/use-cases/logout.use-case.js';
import { RefreshSessionUseCase } from '../../application/use-cases/refresh-session.use-case.js';
import { RegisterUserUseCase } from '../../application/use-cases/register-user.use-case.js';
import { AuthCookieWriter } from './auth-cookie.writer.js';
import { AUTH_RATE_LIMIT } from './auth-rate-limits.js';
import { CurrentUser, type AuthenticatedUser } from './decorators/current-user.decorator.js';
import { Public } from './decorators/public.decorator.js';
import { LoginRequestDto } from './dto/login.request.dto.js';
import { RegisterRequestDto } from './dto/register.request.dto.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerUser: RegisterUserUseCase,
    private readonly loginUser: LoginUseCase,
    private readonly refreshSession: RefreshSessionUseCase,
    private readonly logoutUser: LogoutUseCase,
    private readonly getCurrentUser: GetCurrentUserUseCase,
    private readonly cookies: AuthCookieWriter,
  ) {}

  @Public()
  @Throttle(AUTH_RATE_LIMIT)
  @Post('register')
  register(@Body() dto: RegisterRequestDto): Promise<PendingEmailVerificationView> {
    return this.registerUser.execute(dto);
  }

  @Public()
  @Throttle(AUTH_RATE_LIMIT)
  @HttpCode(HttpStatus.OK)
  @Post('login')
  async login(
    @Body() dto: LoginRequestDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<UserView> {
    const result = await this.loginUser.execute(dto);
    this.cookies.writeSession(response, result.tokens);
    return result.user;
  }

  @Public()
  @Throttle(AUTH_RATE_LIMIT)
  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ status: string }> {
    const tokens = await this.refreshSession.execute({
      refreshToken: this.cookies.readRefreshToken(request) ?? '',
    });
    this.cookies.writeSession(response, tokens);
    return { status: 'refreshed' };
  }

  @Public()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('logout')
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.logoutUser.execute({
      refreshToken: this.cookies.readRefreshToken(request),
    });
    this.cookies.clearSession(response);
  }

  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser): Promise<UserView> {
    return this.getCurrentUser.execute(user.id);
  }

  @Public()
  @Get('csrf')
  csrf(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): { csrfToken: string } {
    return { csrfToken: this.cookies.ensureCsrf(request, response) };
  }
}
