import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { Env } from '../../infrastructure/config/env.schema.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { EMAIL_CHANGE_REQUEST_REPOSITORY } from './application/ports/email-change-request.repository.port.js';
import { EMAIL_VERIFICATION_CHALLENGE_REPOSITORY } from './application/ports/email-verification-challenge.repository.port.js';
import { PASSWORD_HASHER } from './application/ports/password-hasher.port.js';
import { REFRESH_SESSION_REPOSITORY } from './application/ports/refresh-session.repository.port.js';
import { TOKEN_SERVICE } from './application/ports/token-service.port.js';
import { USER_ACCOUNT_REPOSITORY } from './application/ports/user-account.repository.port.js';
import { VERIFICATION_CODE_SERVICE } from './application/ports/verification-code.service.port.js';
import { AuthTokenIssuer } from './application/services/auth-token-issuer.js';
import { EmailVerificationCodeDispatcher } from './application/services/email-verification-code.dispatcher.js';
import { UserDirectoryFacade } from './application/services/user-directory.facade.js';
import { ConfirmEmailChangeUseCase } from './application/use-cases/confirm-email-change.use-case.js';
import { ConfirmEmailVerificationUseCase } from './application/use-cases/confirm-email-verification.use-case.js';
import { EnsureEmailVerifiedUseCase } from './application/use-cases/ensure-email-verified.use-case.js';
import { GetCurrentUserUseCase } from './application/use-cases/get-current-user.use-case.js';
import { LoginUseCase } from './application/use-cases/login.use-case.js';
import { LogoutUseCase } from './application/use-cases/logout.use-case.js';
import { RefreshSessionUseCase } from './application/use-cases/refresh-session.use-case.js';
import { RegisterUserUseCase } from './application/use-cases/register-user.use-case.js';
import { RequestEmailChangeUseCase } from './application/use-cases/request-email-change.use-case.js';
import { RequestEmailVerificationCodeUseCase } from './application/use-cases/request-email-verification-code.use-case.js';
import { EmailChangeRequestOrmEntity } from './infrastructure/persistence/email-change-request.orm-entity.js';
import { EmailVerificationChallengeOrmEntity } from './infrastructure/persistence/email-verification-challenge.orm-entity.js';
import { RefreshSessionOrmEntity } from './infrastructure/persistence/refresh-session.orm-entity.js';
import { TypeOrmEmailChangeRequestRepository } from './infrastructure/persistence/typeorm-email-change-request.repository.js';
import { TypeOrmEmailVerificationChallengeRepository } from './infrastructure/persistence/typeorm-email-verification-challenge.repository.js';
import { TypeOrmRefreshSessionRepository } from './infrastructure/persistence/typeorm-refresh-session.repository.js';
import { TypeOrmUserAccountRepository } from './infrastructure/persistence/typeorm-user-account.repository.js';
import { UserAccountOrmEntity } from './infrastructure/persistence/user-account.orm-entity.js';
import { BcryptPasswordHasher } from './infrastructure/security/bcrypt-password-hasher.js';
import { HmacVerificationCodeService } from './infrastructure/security/hmac-verification-code.service.js';
import { JwtTokenService } from './infrastructure/security/jwt-token.service.js';
import { AuthCookieWriter } from './presentation/http/auth-cookie.writer.js';
import { AuthController } from './presentation/http/auth.controller.js';
import { EmailChangeController } from './presentation/http/email-change.controller.js';
import { EmailVerificationController } from './presentation/http/email-verification.controller.js';
import { CsrfGuard } from './presentation/http/guards/csrf.guard.js';
import { JwtAuthGuard } from './presentation/http/guards/jwt-auth.guard.js';
import { RolesGuard } from './presentation/http/guards/roles.guard.js';
import { VerifiedEmailGuard } from './presentation/http/guards/verified-email.guard.js';
import { USER_DIRECTORY } from './public/user-directory.port.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserAccountOrmEntity,
      RefreshSessionOrmEntity,
      EmailVerificationChallengeOrmEntity,
      EmailChangeRequestOrmEntity,
    ]),
    NotificationsModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get('JWT_ACCESS_SECRET', { infer: true }),
        signOptions: { expiresIn: config.get('JWT_ACCESS_TTL', { infer: true }) },
      }),
    }),
  ],
  controllers: [AuthController, EmailVerificationController, EmailChangeController],
  providers: [
    RegisterUserUseCase,
    LoginUseCase,
    RefreshSessionUseCase,
    LogoutUseCase,
    GetCurrentUserUseCase,
    RequestEmailVerificationCodeUseCase,
    ConfirmEmailVerificationUseCase,
    RequestEmailChangeUseCase,
    ConfirmEmailChangeUseCase,
    EnsureEmailVerifiedUseCase,
    AuthTokenIssuer,
    EmailVerificationCodeDispatcher,
    AuthCookieWriter,
    UserDirectoryFacade,
    { provide: USER_DIRECTORY, useExisting: UserDirectoryFacade },
    { provide: USER_ACCOUNT_REPOSITORY, useClass: TypeOrmUserAccountRepository },
    {
      provide: REFRESH_SESSION_REPOSITORY,
      useClass: TypeOrmRefreshSessionRepository,
    },
    { provide: PASSWORD_HASHER, useClass: BcryptPasswordHasher },
    { provide: TOKEN_SERVICE, useClass: JwtTokenService },
    {
      provide: EMAIL_VERIFICATION_CHALLENGE_REPOSITORY,
      useClass: TypeOrmEmailVerificationChallengeRepository,
    },
    {
      provide: EMAIL_CHANGE_REQUEST_REPOSITORY,
      useClass: TypeOrmEmailChangeRequestRepository,
    },
    { provide: VERIFICATION_CODE_SERVICE, useClass: HmacVerificationCodeService },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: VerifiedEmailGuard },
    { provide: APP_GUARD, useClass: CsrfGuard },
  ],
  exports: [USER_DIRECTORY],
})
export class IdentityModule {}
