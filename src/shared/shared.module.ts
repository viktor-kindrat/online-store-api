import { Global, Module } from '@nestjs/common';
import { DISTRIBUTED_LOCK } from './application/distributed-lock.js';
import { TRANSACTION_MANAGER } from './application/transaction.js';
import { PostgresAdvisoryLock } from './infrastructure/postgres-advisory-lock.js';
import { TypeOrmTransactionManager } from './infrastructure/typeorm-unit-of-work.js';

@Global()
@Module({
  providers: [
    { provide: TRANSACTION_MANAGER, useClass: TypeOrmTransactionManager },
    { provide: DISTRIBUTED_LOCK, useClass: PostgresAdvisoryLock },
  ],
  exports: [TRANSACTION_MANAGER, DISTRIBUTED_LOCK],
})
export class SharedModule {}
