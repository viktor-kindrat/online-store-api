import { Inject, Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import {
  DISTRIBUTED_LOCK,
  type DistributedLock,
} from '../../../shared/application/distributed-lock.js';
import { ExpireReservationsUseCase } from '../application/use-cases/expire-reservations.use-case.js';

const EXPIRY_LOCK = 'orders:reservation-expiry';

@Injectable()
export class ReservationExpiryScheduler {
  constructor(
    private readonly expireReservations: ExpireReservationsUseCase,
    @Inject(DISTRIBUTED_LOCK) private readonly lock: DistributedLock,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handle(): Promise<void> {
    await this.lock.runExclusively(EXPIRY_LOCK, async () => {
      await this.expireReservations.execute();
    });
  }
}
