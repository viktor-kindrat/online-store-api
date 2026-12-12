import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { DistributedLock } from '../application/distributed-lock.js';

@Injectable()
export class PostgresAdvisoryLock implements DistributedLock {
  constructor(private readonly dataSource: DataSource) {}

  async runExclusively(name: string, work: () => Promise<void>): Promise<boolean> {
    const runner = this.dataSource.createQueryRunner();
    await runner.connect();
    try {
      const rows: Array<{ locked: boolean }> = await runner.query(
        'SELECT pg_try_advisory_lock(hashtext($1)) AS locked',
        [name],
      );
      if (!rows[0]?.locked) {
        return false;
      }
      try {
        await work();
      } finally {
        await runner.query('SELECT pg_advisory_unlock(hashtext($1))', [name]);
      }
      return true;
    } finally {
      await runner.release();
    }
  }
}
