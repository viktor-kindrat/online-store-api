import { SetMetadata } from '@nestjs/common';

export const REQUIRES_VERIFIED_EMAIL_KEY = 'requiresVerifiedEmail';

export const RequireVerifiedEmail = (): MethodDecorator & ClassDecorator =>
  SetMetadata(REQUIRES_VERIFIED_EMAIL_KEY, true);
