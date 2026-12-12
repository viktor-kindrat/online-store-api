export const DISTRIBUTED_LOCK = 'DISTRIBUTED_LOCK';

export interface DistributedLock {
  runExclusively(name: string, work: () => Promise<void>): Promise<boolean>;
}
