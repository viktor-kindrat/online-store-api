export const VERIFICATION_CODE_SERVICE = 'VERIFICATION_CODE_SERVICE';

export interface VerificationCodeService {
  generate(): string;
  hash(userId: string, code: string): string;
  matches(userId: string, code: string, codeHash: string): boolean;
}
