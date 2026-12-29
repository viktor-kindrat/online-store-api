import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { PendingEmailVerificationView } from '../../application/results/pending-email-verification-view.js';
import { UserView } from '../../application/results/user-view.js';
import { ConfirmEmailChangeUseCase } from '../../application/use-cases/confirm-email-change.use-case.js';
import { RequestEmailChangeUseCase } from '../../application/use-cases/request-email-change.use-case.js';
import {
  VERIFICATION_CODE_CONFIRM_RATE_LIMIT,
  VERIFICATION_CODE_REQUEST_RATE_LIMIT,
} from './auth-rate-limits.js';
import { CurrentUser, type AuthenticatedUser } from './decorators/current-user.decorator.js';
import { ConfirmEmailChangeRequestDto } from './dto/confirm-email-change.request.dto.js';
import { RequestEmailChangeRequestDto } from './dto/request-email-change.request.dto.js';

@Controller('auth/email-change')
export class EmailChangeController {
  constructor(
    private readonly requestChange: RequestEmailChangeUseCase,
    private readonly confirmChange: ConfirmEmailChangeUseCase,
  ) {}

  @Throttle(VERIFICATION_CODE_REQUEST_RATE_LIMIT)
  @HttpCode(HttpStatus.ACCEPTED)
  @Post('code')
  sendCode(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RequestEmailChangeRequestDto,
  ): Promise<PendingEmailVerificationView> {
    return this.requestChange.execute({ userId: user.id, newEmail: dto.newEmail });
  }

  @Throttle(VERIFICATION_CODE_CONFIRM_RATE_LIMIT)
  @HttpCode(HttpStatus.OK)
  @Post('confirm')
  confirm(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ConfirmEmailChangeRequestDto,
  ): Promise<UserView> {
    return this.confirmChange.execute({ userId: user.id, code: dto.code });
  }
}
