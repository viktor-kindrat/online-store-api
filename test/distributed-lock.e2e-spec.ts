import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module.js';
import {
  DISTRIBUTED_LOCK,
  type DistributedLock,
} from '../src/shared/application/distributed-lock.js';

describe('PostgreSQL advisory lock (e2e)', () => {
  let app: INestApplication;
  let lock: DistributedLock;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    lock = app.get<DistributedLock>(DISTRIBUTED_LOCK);
  });

  afterAll(async () => {
    await app.close();
  });

  it('runs a job on only one worker at a time and frees the lock afterwards', async () => {
    let releaseFirst: () => void = () => undefined;
    const firstHolding = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });
    let firstStarted: () => void = () => undefined;
    const started = new Promise<void>((resolve) => {
      firstStarted = resolve;
    });

    const first = lock.runExclusively('test:exclusive-job', async () => {
      firstStarted();
      await firstHolding;
    });
    await started;
    const second = await lock.runExclusively('test:exclusive-job', () =>
      Promise.resolve(),
    );
    releaseFirst();

    expect(second).toBe(false);
    expect(await first).toBe(true);
    expect(
      await lock.runExclusively('test:exclusive-job', () => Promise.resolve()),
    ).toBe(true);
  });
});
