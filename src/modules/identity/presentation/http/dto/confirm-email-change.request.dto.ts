import { Matches } from 'class-validator';
import { VERIFICATION_CODE_PATTERN } from './verification-code.pattern.js';

export class ConfirmEmailChangeRequestDto {
  @Matches(VERIFICATION_CODE_PATTERN)
  code!: string;
}
