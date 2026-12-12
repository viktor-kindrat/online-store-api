import { describe, expect, it, vi } from 'vitest';
import { EmailVerificationChallenge } from '../../domain/entities/email-verification-challenge.js';
import { UserAccount } from '../../domain/entities/user-account.js';
import { EmailAlreadyVerifiedError } from '../../domain/errors/email-already-verified.error.js';
import { InvalidVerificationCodeError } from '../../domain/errors/invalid-verification-code.error.js';
import { RegistrationPasswordChangedError } from '../../domain/errors/registration-password-changed.error.js';
import type { PasswordHasher } from '../ports/password-hasher.port.js';
import type { EmailVerificationChallengeRepository } from '../ports/email-verification-challenge.repository.port.js';
import type { AuthTokens } from '../ports/token-service.port.js';
import type { UserAccountRepository } from '../ports/user-account.repository.port.js';
import type { VerificationCodeService } from '../ports/verification-code.service.port.js';
import type { AuthTokenIssuer } from '../services/auth-token-issuer.js';
import { ConfirmEmailVerificationUseCase } from './confirm-email-verification.use-case.js';

const TOKENS: AuthTokens = { accessToken: 'access', refreshToken: 'refresh' };
const VALID_CODE = '123456';

function setup(user: UserAccount | null, challenge: EmailVerificationChallenge | null) {
  const users = {
    findByEmail: vi.fn<UserAccountRepository['findByEmail']>().mockResolvedValue(user),
    findById: vi.fn<UserAccountRepository['findById']>(),
    findRegisteredById: vi.fn<UserAccountRepository['findRegisteredById']>(),
    search: vi.fn<UserAccountRepository['search']>(),
    save: vi.fn<UserAccountRepository['save']>().mockResolvedValue(),
  };
  const challenges = {
    findByUserId: vi
      .fn<EmailVerificationChallengeRepository['findByUserId']>()
      .mockResolvedValue(challenge),
    save: vi.fn<EmailVerificationChallengeRepository['save']>().mockResolvedValue(),
    deleteByUserId: vi.fn<EmailVerificationChallengeRepository['deleteByUserId']>().mockResolvedValue(),
  };
  const codes: VerificationCodeService = {
    generate: () => VALID_CODE,
    hash: (_userId, code) => `hash:${code}`,
    matches: (_userId, code, codeHash) => codeHash === `hash:${code}`,
  };
  const hasher: PasswordHasher = {
    hash: (plainText) => Promise.resolve(`hashed:${plainText}`),
    compare: (plainText, hash) => Promise.resolve(hash === `hashed:${plainText}`),
  };
  const issue = vi.fn<AuthTokenIssuer['issue']>().mockResolvedValue(TOKENS);
  const issuer = { issue } as unknown as AuthTokenIssuer;
  return {
    useCase: new ConfirmEmailVerificationUseCase(users, challenges, codes, issuer, hasher),
    users,
    challenges,
    issue,
  };
}

function unverifiedUser(): UserAccount {
  return new UserAccount('user-1', 'buyer@example.com', 'hashed:pw', 'CUSTOMER', null);
}

function activeChallenge(): EmailVerificationChallenge {
  return EmailVerificationChallenge.issue('user-1', `hash:${VALID_CODE}`, new Date());
}

describe('ConfirmEmailVerificationUseCase', () => {
  it('verifies the account, clears the challenge and issues a session', async () => {
    const { useCase, users, challenges, issue } = setup(unverifiedUser(), activeChallenge());

    const result = await useCase.execute({ email: 'Buyer@Example.com', code: VALID_CODE });

    expect(result).toEqual({
      user: { id: 'user-1', email: 'buyer@example.com', role: 'CUSTOMER', emailVerified: true },
      tokens: TOKENS,
    });
    expect(users.save.mock.calls[0]?.[0].isEmailVerified).toBe(true);
    expect(challenges.deleteByUserId).toHaveBeenCalledWith('user-1');
    expect(issue).toHaveBeenCalledOnce();
  });

  it('verifies when the client proves the password it registered with', async () => {
    const { useCase, issue } = setup(unverifiedUser(), activeChallenge());

    await useCase.execute({ email: 'buyer@example.com', code: VALID_CODE, password: 'pw' });

    expect(issue).toHaveBeenCalledOnce();
  });

  it('refuses to verify a registration whose password was replaced by someone else', async () => {
    const { useCase, users, issue } = setup(unverifiedUser(), activeChallenge());

    await expect(
      useCase.execute({ email: 'buyer@example.com', code: VALID_CODE, password: 'mine' }),
    ).rejects.toBeInstanceOf(RegistrationPasswordChangedError);
    expect(users.save).not.toHaveBeenCalled();
    expect(issue).not.toHaveBeenCalled();
  });

  it('counts a wrong code as a failed attempt and issues no session', async () => {
    const { useCase, challenges, issue } = setup(unverifiedUser(), activeChallenge());

    await expect(useCase.execute({ email: 'buyer@example.com', code: '000000' })).rejects.toBeInstanceOf(
      InvalidVerificationCodeError,
    );
    expect(challenges.save.mock.calls[0]?.[0].failedAttempts).toBe(1);
    expect(issue).not.toHaveBeenCalled();
  });

  it('rejects an unknown email without revealing it', async () => {
    const { useCase } = setup(null, null);

    await expect(useCase.execute({ email: 'ghost@example.com', code: VALID_CODE })).rejects.toBeInstanceOf(
      InvalidVerificationCodeError,
    );
  });

  it('rejects an account that is already verified', async () => {
    const verified = unverifiedUser().verifyEmail(new Date());
    const { useCase } = setup(verified, null);

    await expect(useCase.execute({ email: verified.email, code: VALID_CODE })).rejects.toBeInstanceOf(
      EmailAlreadyVerifiedError,
    );
  });
});
