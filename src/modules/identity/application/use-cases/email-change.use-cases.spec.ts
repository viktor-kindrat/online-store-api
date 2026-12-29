import { describe, expect, it, vi } from 'vitest';
import type { EmailChangeNotifier } from '../../../notifications/public/index.js';
import type { EmailChangeRequest } from '../../domain/entities/email-change-request.js';
import { UserAccount } from '../../domain/entities/user-account.js';
import { EmailAlreadyRegisteredError } from '../../domain/errors/email-already-registered.error.js';
import { EmailUnchangedError } from '../../domain/errors/email-unchanged.error.js';
import { InvalidVerificationCodeError } from '../../domain/errors/invalid-verification-code.error.js';
import { VerificationCodeThrottledError } from '../../domain/errors/verification-code-throttled.error.js';
import type { EmailVerificationChallengeRepository } from '../ports/email-verification-challenge.repository.port.js';
import type { UserAccountRepository } from '../ports/user-account.repository.port.js';
import type { VerificationCodeService } from '../ports/verification-code.service.port.js';
import { ConfirmEmailChangeUseCase } from './confirm-email-change.use-case.js';
import { RequestEmailChangeUseCase } from './request-email-change.use-case.js';

const CODE = '123456';
const USER_ID = 'user-1';
const OLD_EMAIL = 'old@example.com';
const NEW_EMAIL = 'new@example.com';

function account(id: string, email: string): UserAccount {
  return new UserAccount(id, email, 'pw', 'CUSTOMER', new Date());
}

function setup() {
  const accounts = new Map([[USER_ID, account(USER_ID, OLD_EMAIL)]]);
  const pending = new Map<string, EmailChangeRequest>();
  const users: UserAccountRepository = {
    findById: (id) => Promise.resolve(accounts.get(id) ?? null),
    findByEmail: (email) =>
      Promise.resolve([...accounts.values()].find((user) => user.email === email) ?? null),
    findRegisteredById: vi.fn<UserAccountRepository['findRegisteredById']>(),
    search: vi.fn<UserAccountRepository['search']>(),
    save: (user) => Promise.resolve(void accounts.set(user.id, user)),
  };
  const requests = {
    findByUserId: (id: string) => Promise.resolve(pending.get(id) ?? null),
    save: (request: EmailChangeRequest) =>
      Promise.resolve(void pending.set(request.challenge.userId, request)),
    deleteByUserId: (id: string) => Promise.resolve(void pending.delete(id)),
  };
  const challenges = {
    findByUserId: vi.fn<EmailVerificationChallengeRepository['findByUserId']>(),
    save: vi.fn<EmailVerificationChallengeRepository['save']>(),
    deleteByUserId: vi.fn<EmailVerificationChallengeRepository['deleteByUserId']>().mockResolvedValue(),
  };
  const codes: VerificationCodeService = {
    generate: () => CODE,
    hash: (_userId, code) => `hash:${code}`,
    matches: (_userId, code, codeHash) => codeHash === `hash:${code}`,
  };
  const send = vi.fn<EmailChangeNotifier['sendEmailChangeCode']>().mockResolvedValue();
  const request = new RequestEmailChangeUseCase(users, requests, codes, {
    sendEmailChangeCode: send,
  });
  const confirm = new ConfirmEmailChangeUseCase(users, requests, challenges, codes);
  return {
    accounts,
    pending,
    send,
    request: (newEmail: string) => request.execute({ userId: USER_ID, newEmail }),
    confirm: (code: string) => confirm.execute({ userId: USER_ID, code }),
  };
}

describe('changing the account email', () => {
  it('sends the code to the new address and keeps the old email until it is confirmed', async () => {
    const { accounts, send, request, confirm } = setup();

    await request('New@Example.com');

    expect(send.mock.calls[0]?.[0]).toMatchObject({ newEmail: NEW_EMAIL, code: CODE });
    expect(accounts.get(USER_ID)?.email).toBe(OLD_EMAIL);

    await expect(confirm(CODE)).resolves.toMatchObject({ email: NEW_EMAIL, emailVerified: true });
    expect(accounts.get(USER_ID)?.email).toBe(NEW_EMAIL);
    await expect(confirm(CODE)).rejects.toBeInstanceOf(InvalidVerificationCodeError);
  });

  it('keeps the old email and counts the attempt when the code is wrong', async () => {
    const { accounts, pending, request, confirm } = setup();
    await request(NEW_EMAIL);

    await expect(confirm('000000')).rejects.toBeInstanceOf(InvalidVerificationCodeError);

    expect(accounts.get(USER_ID)?.email).toBe(OLD_EMAIL);
    expect(pending.get(USER_ID)?.challenge.failedAttempts).toBe(1);
  });

  it('rejects the current email and an email of another account', async () => {
    const { accounts, send, request } = setup();
    accounts.set('user-2', account('user-2', NEW_EMAIL));

    await expect(request(OLD_EMAIL)).rejects.toBeInstanceOf(EmailUnchangedError);
    await expect(request(NEW_EMAIL)).rejects.toBeInstanceOf(EmailAlreadyRegisteredError);
    expect(send).not.toHaveBeenCalled();
  });

  it('rejects the confirmation when the email was taken in the meantime', async () => {
    const { accounts, request, confirm } = setup();
    await request(NEW_EMAIL);
    accounts.set('user-2', account('user-2', NEW_EMAIL));

    await expect(confirm(CODE)).rejects.toBeInstanceOf(EmailAlreadyRegisteredError);
    expect(accounts.get(USER_ID)?.email).toBe(OLD_EMAIL);
  });

  it('does not let another address bypass the resend cooldown', async () => {
    const { pending, request } = setup();
    await request(NEW_EMAIL);

    await expect(request('other@example.com')).rejects.toBeInstanceOf(
      VerificationCodeThrottledError,
    );
    expect(pending.get(USER_ID)?.newEmail).toBe(NEW_EMAIL);
  });
});
