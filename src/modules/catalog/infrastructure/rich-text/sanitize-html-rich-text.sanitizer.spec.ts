import { describe, expect, it } from 'vitest';
import { SanitizeHtmlRichTextSanitizer } from './sanitize-html-rich-text.sanitizer.js';

const sanitizer = new SanitizeHtmlRichTextSanitizer();

describe('SanitizeHtmlRichTextSanitizer', () => {
  it('keeps the formatting the editor produces', () => {
    const html =
      '<h2>Склад</h2><p><strong>Вовна</strong> <em>80%</em></p><ol start="3"><li>Пункт</li></ol>';

    expect(sanitizer.sanitize(html)).toBe(html);
  });

  it('removes scripts, event handlers and javascript links', () => {
    const html =
      '<p onclick="steal()">Текст<script>alert(1)</script></p><a href="javascript:alert(1)">лінк</a><img src="x" onerror="alert(1)">';

    const clean = sanitizer.sanitize(html);

    expect(clean).not.toMatch(/script|onclick|onerror|javascript/i);
    expect(clean).toContain('<p>Текст</p>');
  });

  it('forces rel=noopener on links that open a new tab', () => {
    expect(
      sanitizer.sanitize('<a href="https://example.com" target="_blank" rel="opener">x</a>'),
    ).toBe('<a href="https://example.com" target="_blank" rel="noopener noreferrer">x</a>');
  });

  it('keeps only whitelisted inline styles', () => {
    expect(
      sanitizer.sanitize(
        '<span style="color: #a90118; background-image: url(https://evil.example)">x</span>',
      ),
    ).toBe('<span style="color:#a90118">x</span>');
  });

  it('drops iframes and embedded objects with their content', () => {
    expect(
      sanitizer.sanitize('<iframe src="https://evil.example"></iframe><object data="x"></object><p>ok</p>'),
    ).toBe('<p>ok</p>');
  });
});
