import type { Response } from 'express';

export interface StoredMedia {
  contentType: string;
  data: Buffer;
}

const MEDIA_CONTENT_SECURITY_POLICY =
  "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox";
const MEDIA_CACHE_CONTROL = 'public, max-age=86400';

export function sendStoredMedia(response: Response, media: StoredMedia): void {
  response.setHeader('Content-Type', media.contentType);
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Content-Security-Policy', MEDIA_CONTENT_SECURITY_POLICY);
  response.setHeader('Cache-Control', MEDIA_CACHE_CONTROL);
  response.send(media.data);
}
