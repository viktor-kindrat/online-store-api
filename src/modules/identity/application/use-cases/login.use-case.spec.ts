import { describe, expect, it, vi } from 'vitest';
import { UserAccount } from '../../domain/entities/user-account.js';
import { InvalidCredentialsError } from '../../domain/errors/invalid-credentials.error.js';
import type { PasswordHasher } from '../ports/password-hasher.port.js';
import type { AuthTokens } from '../ports/token-service.port.js';
import type { UserAccountRepository } from '../ports/user-account.repository.port.js';
import type { AuthTokenIssuer } from '../services/auth-token-issuer.js';
import { LoginUseCase } from './login.use-case.js';

const TOKENS: AuthTokens = { accessToken: 'access', refreshToken: 'refresh' };

function setup(user: UserAccount | null) {
  const users = {
    findByEmail: vi.fn<UserAccountRepository['findByEmail']>().mockResolvedValue(user),
    findById: vi.fn<UserAccountRepository['findById']>(),
    findRegisteredById: vi.fn<UserAccountRepository['findRegisteredById']>(),
    search: vi.fn<UserAccountRepository['search']>(),
    save: vi.fn<UserAccountRepository['save']>(),
  };
  const compare = vi.fn<PasswordHasher['compare']>(
    (plainText, hash) => Promise.resolve(hash === `hashed:${plainText}`),
  );
  const hash = vi.fn<PasswordHasher['hash']>((plainText) =>
    Promise.resolve(`hashed:${plainText}`),
  );
  const issuer = {
    issue: vi.fn<AuthTokenIssuer['issue']>().mockResolvedValue(TOKENS),
  } as unknown as AuthTokenIssuer;
  return { useCase: new LoginUseCase(users, { hash, compare }, issuer), compare, hash };
}

describe('LoginUseCase', () => {
  it('signs in with the right password', async () => {
    const user = new UserAccount('user-1', 'buyer@example.com', 'hashed:pw', 'CUSTOMER', new Date());
    const { useCase } = setup(user);

    const result = await useCase.execute({ email: 'Buyer@Example.com', password: 'pw' });

    expect(result.tokens).toBe(TOKENS);
  });

  it('spends a password comparison on an unknown email so timing does not reveal it', async () => {
    const { useCase, compare, hash } = setup(null);

    await expect(
      useCase.execute({ email: 'ghost@example.com', password: 'pw' }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
    await expect(
      useCase.execute({ email: 'ghost@example.com', password: 'pw' }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);

    expect(compare).toHaveBeenCalledTimes(2);
    expect(hash).toHaveBeenCalledOnce();
  });
});
