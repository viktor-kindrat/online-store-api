import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import type { Env } from '../config/env.schema.js';
import { CACHE_STORE } from './cache.port.js';
import { NullCacheStore } from './null-cache.store.js';
import { RedisCacheStore } from './redis-cache.store.js';

@Global()
@Module({
  providers: [
    {
      provide: CACHE_STORE,
      useFactory: (config: ConfigService<Env, true>) => {
        const url = config.get('REDIS_URL', { infer: true });
        return url ? new RedisCacheStore(new Redis(url)) : new NullCacheStore();
      },
      inject: [ConfigService],
    },
  ],
  exports: [CACHE_STORE],
})
export class CacheModule {}
