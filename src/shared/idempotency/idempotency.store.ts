export const IDEMPOTENCY_STORE = 'IDEMPOTENCY_STORE';

export interface IdempotencyClaim {
  key: string;
  ownerId: string;
  requestFingerprint: string;
}

export interface CompletedIdempotentRequest {
  requestFingerprint: string;
  responseStatus: number;
  responseBody: unknown;
}

export type IdempotencyClaimResult =
  | { outcome: 'claimed' }
  | { outcome: 'in_progress'; requestFingerprint: string }
  | { outcome: 'completed'; response: CompletedIdempotentRequest };

export interface IdempotencyStore {
  claim(claim: IdempotencyClaim, staleBefore: Date): Promise<IdempotencyClaimResult>;
  complete(
    key: string,
    ownerId: string,
    responseStatus: number,
    responseBody: unknown,
  ): Promise<void>;
  release(key: string, ownerId: string): Promise<void>;
}
