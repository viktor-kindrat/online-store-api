export type DomainErrorKind =
  | 'conflict'
  | 'not_found'
  | 'unauthorized'
  | 'forbidden'
  | 'validation'
  | 'unprocessable'
  | 'too_many_requests'
  | 'unavailable';

export type DomainErrorDetails = Readonly<Record<string, string | number>>;

export abstract class DomainError extends Error {
  abstract readonly kind: DomainErrorKind;
  abstract readonly code: string;
  readonly details: DomainErrorDetails = {};
}
