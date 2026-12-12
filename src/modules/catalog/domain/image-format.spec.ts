import { describe, expect, it } from 'vitest';
import { detectImageFormat } from './image-format.js';

const bytes = (...values: number[]): Buffer => Buffer.from(values);

describe('detectImageFormat', () => {
  it.each([
    ['PNG', bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00), 'image/png', '.png'],
    ['JPEG', bytes(0xff, 0xd8, 0xff, 0xe0, 0x00), 'image/jpeg', '.jpg'],
    ['GIF', Buffer.from('GIF89a....'), 'image/gif', '.gif'],
    ['WebP', Buffer.from('RIFF\u0000\u0000\u0000\u0000WEBPVP8 '), 'image/webp', '.webp'],
  ])('recognises %s by its signature', (_name, data, contentType, extension) => {
    expect(detectImageFormat(data)).toEqual({ contentType, extension });
  });

  it.each([
    ['SVG markup', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')],
    ['HTML disguised as an image', Buffer.from('<!doctype html><script>alert(1)</script>')],
    ['a truncated PNG header', bytes(0x89, 0x50, 0x4e)],
    ['an empty file', Buffer.alloc(0)],
  ])('rejects %s', (_name, data) => {
    expect(detectImageFormat(data)).toBeNull();
  });
});
