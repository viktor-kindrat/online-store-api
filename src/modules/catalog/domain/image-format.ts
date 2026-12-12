export interface ImageFormat {
  contentType: string;
  extension: string;
}

interface ImageSignature {
  format: ImageFormat;
  matches: (data: Uint8Array) => boolean;
}

const startsWith = (data: Uint8Array, bytes: readonly number[], offset = 0): boolean =>
  data.length >= offset + bytes.length &&
  bytes.every((byte, index) => data[offset + index] === byte);

const ascii = (text: string): number[] =>
  Array.from(text, (character) => character.charCodeAt(0));

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff];
const WEBP_RIFF_OFFSET = 0;
const WEBP_FORMAT_OFFSET = 8;

const SIGNATURES: readonly ImageSignature[] = [
  {
    format: { contentType: 'image/png', extension: '.png' },
    matches: (data) => startsWith(data, PNG_SIGNATURE),
  },
  {
    format: { contentType: 'image/jpeg', extension: '.jpg' },
    matches: (data) => startsWith(data, JPEG_SIGNATURE),
  },
  {
    format: { contentType: 'image/gif', extension: '.gif' },
    matches: (data) =>
      startsWith(data, ascii('GIF87a')) || startsWith(data, ascii('GIF89a')),
  },
  {
    format: { contentType: 'image/webp', extension: '.webp' },
    matches: (data) =>
      startsWith(data, ascii('RIFF'), WEBP_RIFF_OFFSET) &&
      startsWith(data, ascii('WEBP'), WEBP_FORMAT_OFFSET),
  },
];

export function detectImageFormat(data: Uint8Array): ImageFormat | null {
  return SIGNATURES.find((signature) => signature.matches(data))?.format ?? null;
}
