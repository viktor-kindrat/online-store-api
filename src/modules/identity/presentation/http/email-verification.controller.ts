import { Body, Controller, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { PendingEmailVerificationView } from '../../application/results/pending-email-verification-view.js';
import { UserView } from '../../application/results/user-view.js';
import { ConfirmEmailVerificationUseCase } from '../../application/use-cases/confirm-email-verification.use-case.js';
import { RequestEmailVerificationCodeUseCase } from '../../application/use-cases/request-email-verification-code.use-case.js';
import { AuthCookieWriter } from './auth-cookie.writer.js';
import {
  VERIFICATION_CODE_CONFIRM_RATE_LIMIT,
  VERIFICATION_CODE_REQUEST_RATE_LIMIT,
} from './auth-rate-limits.js';
import { Public } from './decorators/public.decorator.js';
import { ConfirmEmailVerificationRequestDto } from './dto/confirm-email-verification.request.dto.js';
import { RequestVerificationCodeRequestDto } from './dto/request-verification-code.request.dto.js';

@Controller('auth/email-verification')
export class EmailVerificationController {
  constructor(
    private readonly requestCode: RequestEmailVerificationCodeUseCase,
    private readonly confirmVerification: ConfirmEmailVerificationUseCase,
    private readonly cookies: AuthCookieWriter,
  ) {}

  @Public()
  @Throttle(VERIFICATION_CODE_REQUEST_RATE_LIMIT)
  @HttpCode(HttpStatus.ACCEPTED)
  @Post('code')
  sendCode(
    @Body() dto: RequestVerificationCodeRequestDto,
  ): Promise<PendingEmailVerificationView> {
    return this.requestCode.execute(dto);
  }

  @Public()
  @Throttle(VERIFICATION_CODE_CONFIRM_RATE_LIMIT)
  @HttpCode(HttpStatus.OK)
  @Post('confirm')
  async confirm(
    @Body() dto: ConfirmEmailVerificationRequestDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<UserView> {
    const result = await this.confirmVerification.execute(dto);
    this.cookies.writeSession(response, result.tokens);
    return result.user;
  }
}
