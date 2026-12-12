import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { EnsureEmailVerifiedUseCase } from '../../../application/use-cases/ensure-email-verified.use-case.js';
import type { AuthenticatedUser } from '../decorators/current-user.decorator.js';
import { REQUIRES_VERIFIED_EMAIL_KEY } from '../decorators/require-verified-email.decorator.js';

@Injectable()
export class VerifiedEmailGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly ensureEmailVerified: EnsureEmailVerifiedUseCase,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<boolean>(REQUIRES_VERIFIED_EMAIL_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required) {
      return true;
    }
    const { user } = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    if (user) {
      await this.ensureEmailVerified.execute(user.id);
    }
    return true;
  }
}
