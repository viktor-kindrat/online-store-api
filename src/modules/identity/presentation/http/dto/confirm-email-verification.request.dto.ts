import { IsEmail, Matches, MaxLength } from 'class-validator';
import { EMAIL_VERIFICATION_POLICY } from '../../../domain/email-verification.policy.js';

const CODE_PATTERN = new RegExp(`^\\d{${EMAIL_VERIFICATION_POLICY.codeLength}}$`);

export class ConfirmEmailVerificationRequestDto {
  @IsEmail()
  @MaxLength(320)
  email!: string;

  @Matches(CODE_PATTERN)
  code!: string;
}
