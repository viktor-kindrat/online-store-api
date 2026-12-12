import { describe, expect, it, vi } from 'vitest';
import type { EmailVerificationNotifier } from '../../../notifications/public/index.js';
import { UserAccount } from '../../domain/entities/user-account.js';
import type { EmailVerificationChallengeRepository } from '../ports/email-verification-challenge.repository.port.js';
import type { VerificationCodeService } from '../ports/verification-code.service.port.js';
import { EmailVerificationCodeDispatcher } from './email-verification-code.dispatcher.js';

function setup(send: EmailVerificationNotifier['sendVerificationCode']) {
  const challenges = {
    findByUserId: vi.fn<EmailVerificationChallengeRepository['findByUserId']>().mockResolvedValue(null),
    save: vi.fn<EmailVerificationChallengeRepository['save']>().mockResolvedValue(),
    deleteByUserId: vi.fn<EmailVerificationChallengeRepository['deleteByUserId']>(),
  };
  const codes: VerificationCodeService = {
    generate: () => '123456',
    hash: (_userId, code) => `hash:${code}`,
    matches: () => true,
  };
  const dispatcher = new EmailVerificationCodeDispatcher(challenges, codes, {
    sendVerificationCode: send,
  });
  return { dispatcher, challenges };
}

const USER = new UserAccount('user-1', 'buyer@example.com', 'pw', 'CUSTOMER', null);

describe('EmailVerificationCodeDispatcher', () => {
  it('stores the challenge once the code has been sent', async () => {
    const { dispatcher, challenges } = setup(() => Promise.resolve());

    await dispatcher.dispatch(USER);

    expect(challenges.save).toHaveBeenCalledOnce();
  });

  it('keeps the previous challenge and send quota when the email cannot be sent', async () => {
    const failure = new Error('delivery failed');
    const { dispatcher, challenges } = setup(() => Promise.reject(failure));

    await expect(dispatcher.dispatch(USER)).rejects.toBe(failure);
    expect(challenges.save).not.toHaveBeenCalled();
  });
});
