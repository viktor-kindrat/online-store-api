import { ConfigService } from '@nestjs/config';
import type { Env } from '../../../../infrastructure/config/env.schema.js';
import { OrderMediaUrlNormalizer } from './order-media-url.normalizer.js';

function makeNormalizer(baseUrl: string | undefined): OrderMediaUrlNormalizer {
  const config = {
    get: () => baseUrl,
  } as unknown as ConfigService<Env, true>;
  return new OrderMediaUrlNormalizer(config);
}

describe('OrderMediaUrlNormalizer', () => {
  it('rewrites a stale media host to the configured base', () => {
    const media = makeNormalizer('https://new-bucket.example.com');

    expect(
      media.resolve('https://old-bucket.example.com/products/abc/img.webp'),
    ).toBe('https://new-bucket.example.com/products/abc/img.webp');
  });

  it('strips a trailing slash from the configured base', () => {
    const media = makeNormalizer('https://new-bucket.example.com/');

    expect(media.resolve('https://old.example.com/products/x.webp')).toBe(
      'https://new-bucket.example.com/products/x.webp',
    );
  });

  it('keeps the object path intact for a path-style base', () => {
    const media = makeNormalizer('https://minio.example.com/media');

    expect(
      media.resolve('https://old-host.example.com/media/products/x.webp'),
    ).toBe('https://minio.example.com/media/products/x.webp');
  });

  it('preserves the query string', () => {
    const media = makeNormalizer('https://new-bucket.example.com');

    expect(
      media.resolve('https://old.example.com/products/x.webp?v=2'),
    ).toBe('https://new-bucket.example.com/products/x.webp?v=2');
  });

  it('leaves a relative url unchanged', () => {
    const media = makeNormalizer('https://new-bucket.example.com');

    expect(media.resolve('/api/v1/media/abc')).toBe('/api/v1/media/abc');
  });

  it('returns null unchanged', () => {
    const media = makeNormalizer('https://new-bucket.example.com');

    expect(media.resolve(null)).toBeNull();
  });

  it('leaves urls unchanged when no base is configured', () => {
    const media = makeNormalizer(undefined);

    expect(media.resolve('https://old.example.com/products/x.webp')).toBe(
      'https://old.example.com/products/x.webp',
    );
  });
});
