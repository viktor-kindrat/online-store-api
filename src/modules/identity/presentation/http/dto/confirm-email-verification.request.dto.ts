import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { VERIFICATION_CODE_PATTERN } from './verification-code.pattern.js';

export class ConfirmEmailVerificationRequestDto {
  @IsEmail()
  @MaxLength(320)
  email!: string;

  @Matches(VERIFICATION_CODE_PATTERN)
  code!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  password?: string;
}
