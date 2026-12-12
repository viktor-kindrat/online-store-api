export const RICH_TEXT_SANITIZER = 'RICH_TEXT_SANITIZER';

export interface RichTextSanitizer {
  sanitize(html: string): string;
}
