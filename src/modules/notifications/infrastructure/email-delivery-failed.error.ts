import {
  DomainError,
  type DomainErrorKind,
} from '../../../shared/domain/domain-error.js';

export class EmailDeliveryFailedError extends DomainError {
  readonly kind: DomainErrorKind = 'unavailable';
  readonly code = 'EMAIL_DELIVERY_FAILED';

  constructor(reason: string) {
    super('Email could not be sent, try again later');
    this.name = 'EmailDeliveryFailedError';
    this.cause = reason;
  }
}
