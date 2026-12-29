import type { EmailChangeRequest } from '../../domain/entities/email-change-request.js';

export const EMAIL_CHANGE_REQUEST_REPOSITORY = 'EMAIL_CHANGE_REQUEST_REPOSITORY';

export interface EmailChangeRequestRepository {
  findByUserId(userId: string): Promise<EmailChangeRequest | null>;
  save(request: EmailChangeRequest): Promise<void>;
  deleteByUserId(userId: string): Promise<void>;
}
