import { describe, expect, it, vi } from 'vitest';
import { UserAccount } from '../../domain/entities/user-account.js';
import { EmailAlreadyRegisteredError } from '../../domain/errors/email-already-registered.error.js';
import type { PasswordHasher } from '../ports/password-hasher.port.js';
import type { UserAccountRepository } from '../ports/user-account.repository.port.js';
import type { PendingEmailVerificationView } from '../results/pending-email-verification-view.js';
import type { EmailVerificationCodeDispatcher } from '../services/email-verification-code.dispatcher.js';
import { RegisterUserUseCase } from './register-user.use-case.js';

const PASSWORD = 'correct-horse';
const PENDING: PendingEmailVerificationView = {
  email: 'buyer@example.com',
  codeExpiresAt: '2026-12-12T12:10:00.000Z',
  resendAvailableAt: '2026-12-12T12:01:00.000Z',
};

function setup(existing: UserAccount | null) {
  const users = {
    findByEmail: vi.fn<UserAccountRepository['findByEmail']>().mockResolvedValue(existing),
    findById: vi.fn<UserAccountRepository['findById']>(),
    findRegisteredById: vi.fn<UserAccountRepository['findRegisteredById']>(),
    search: vi.fn<UserAccountRepository['search']>(),
    save: vi.fn<UserAccountRepository['save']>().mockResolvedValue(),
  };
  const hasher: PasswordHasher = {
    hash: (plainText) => Promise.resolve(`hashed:${plainText}`),
    compare: (plainText, hash) => Promise.resolve(hash === `hashed:${plainText}`),
  };
  const dispatch = vi.fn<EmailVerificationCodeDispatcher['dispatch']>().mockResolvedValue(PENDING);
  const dispatcher = { dispatch } as unknown as EmailVerificationCodeDispatcher;
  return { useCase: new RegisterUserUseCase(users, hasher, dispatcher), users, dispatch };
}

function existingAccount(emailVerifiedAt: Date | null): UserAccount {
  return new UserAccount(
    'user-1',
    'buyer@example.com',
    `hashed:${PASSWORD}`,
    'CUSTOMER',
    emailVerifiedAt,
  );
}

describe('RegisterUserUseCase', () => {
  it('creates the account and sends a verification code', async () => {
    const { useCase, users, dispatch } = setup(null);

    await expect(useCase.execute({ email: 'Buyer@Example.com', password: PASSWORD })).resolves.toBe(
      PENDING,
    );
    expect(users.save).toHaveBeenCalledOnce();
    expect(dispatch).toHaveBeenCalledOnce();
  });

  it('resends the code when the same unverified registration is submitted again', async () => {
    const { useCase, users, dispatch } = setup(existingAccount(null));

    await expect(useCase.execute({ email: 'buyer@example.com', password: PASSWORD })).resolves.toBe(
      PENDING,
    );
    expect(users.save).not.toHaveBeenCalled();
    expect(dispatch.mock.calls[0]?.[0].id).toBe('user-1');
  });

  it('lets the email owner take over an unverified registration with a new password', async () => {
    const { useCase, users, dispatch } = setup(existingAccount(null));

    await expect(
      useCase.execute({ email: 'buyer@example.com', password: 'other-password' }),
    ).resolves.toBe(PENDING);
    const saved = users.save.mock.calls[0]?.[0];
    expect(saved?.id).toBe('user-1');
    expect(saved?.passwordHash).toBe('hashed:other-password');
    expect(saved?.isEmailVerified).toBe(false);
    expect(dispatch.mock.calls[0]?.[0].passwordHash).toBe('hashed:other-password');
  });

  it('keeps the old password when a new code cannot be sent yet', async () => {
    const { useCase, users, dispatch } = setup(existingAccount(null));
    dispatch.mockRejectedValueOnce(new Error('throttled'));

    await expect(
      useCase.execute({ email: 'buyer@example.com', password: 'other-password' }),
    ).rejects.toThrow('throttled');
    expect(users.save).not.toHaveBeenCalled();
  });

  it('rejects an already verified email', async () => {
    const { useCase, dispatch } = setup(existingAccount(new Date()));

    await expect(useCase.execute({ email: 'buyer@example.com', password: PASSWORD })).rejects.toBeInstanceOf(
      EmailAlreadyRegisteredError,
    );
    expect(dispatch).not.toHaveBeenCalled();
  });
});
