import { Injectable } from '@nestjs/common';
import sanitizeHtml from 'sanitize-html';
import type { RichTextSanitizer } from '../../application/ports/rich-text-sanitizer.port.js';

const RICH_TEXT_TAGS = [
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'code',
  'pre',
  'blockquote',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ul',
  'ol',
  'li',
  'hr',
  'a',
  'img',
  'span',
];

const STYLE_RULES: Record<string, RegExp[]> = {
  'font-size': [/^\d{1,3}(?:\.\d{1,3})?(?:px|rem|em|%)$/],
  width: [/^\d{1,4}(?:\.\d{1,3})?(?:px|%)$/],
  height: [/^(?:auto|\d{1,4}(?:\.\d{1,3})?px)$/],
  color: [
    /^(?:#[\da-f]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(?:,\s*(?:0|1|0?\.\d{1,3})\s*)?\)|[a-z]{3,20})$/i,
  ],
};

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: RICH_TEXT_TAGS,
  allowedAttributes: {
    a: ['href', 'target', 'rel', 'title', 'style'],
    img: ['src', 'alt', 'title', 'style'],
    ol: ['start', 'style'],
    '*': ['title', 'style'],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowedSchemesByTag: { img: ['http', 'https'] },
  allowProtocolRelative: false,
  allowedStyles: { '*': STYLE_RULES },
  disallowedTagsMode: 'discard',
  exclusiveFilter: (frame) => frame.tag === 'img' && !frame.attribs.src,
  transformTags: {
    a: (tagName, attribs) => {
      const { target, rel: _rel, ...rest } = attribs;
      return {
        tagName,
        attribs:
          target === '_blank'
            ? { ...rest, target, rel: 'noopener noreferrer' }
            : rest,
      };
    },
    ol: (tagName, attribs) => {
      const { start, ...rest } = attribs;
      return {
        tagName,
        attribs: start && /^\d{1,6}$/.test(start) ? { ...rest, start } : rest,
      };
    },
  },
};

@Injectable()
export class SanitizeHtmlRichTextSanitizer implements RichTextSanitizer {
  sanitize(html: string): string {
    return sanitizeHtml(html, OPTIONS);
  }
}
