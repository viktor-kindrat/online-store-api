import { html, type SafeHtml } from '@nestjs/mail';
import { EMAIL_BRAND as BRAND } from './brand.js';
import type { EmailBlock } from './email-block.js';

interface BlockRenderer<TBlock extends EmailBlock> {
  html(block: TBlock): SafeHtml;
  text(block: TBlock): string;
}

type BlockRenderers = {
  [Kind in EmailBlock['kind']]: BlockRenderer<
    Extract<EmailBlock, { kind: Kind }>
  >;
};

const PARAGRAPH_STYLE = `margin:0 0 16px;font-family:${BRAND.fonts.body};font-size:15px;line-height:24px;color:${BRAND.colors.foreground};`;
const CAPTION_STYLE = `margin:0 0 8px;font-family:${BRAND.fonts.body};font-size:13px;line-height:20px;color:${BRAND.colors.muted};text-align:center;`;
const CODE_STYLE = `display:inline-block;padding:16px 18px 16px 28px;border:1px solid ${BRAND.colors.border};border-radius:12px;background:${BRAND.colors.surfaceMuted};font-family:${BRAND.fonts.mono};font-size:32px;line-height:40px;font-weight:600;letter-spacing:10px;color:${BRAND.colors.foreground};`;
const BUTTON_STYLE = `display:inline-block;padding:14px 28px;border-radius:10px;background:${BRAND.colors.accent};font-family:${BRAND.fonts.body};font-size:15px;line-height:20px;font-weight:600;color:${BRAND.colors.accentForeground};text-decoration:none;`;
const NOTE_STYLE = `margin:0 0 16px;font-family:${BRAND.fonts.body};font-size:13px;line-height:20px;color:${BRAND.colors.muted};`;
const DETAIL_LABEL_STYLE = `padding:8px 0;font-family:${BRAND.fonts.body};font-size:14px;color:${BRAND.colors.muted};border-bottom:1px solid ${BRAND.colors.border};`;
const ITEM_NAME_STYLE = `margin:0;font-family:${BRAND.fonts.body};font-size:14px;line-height:20px;font-weight:600;color:${BRAND.colors.foreground};`;
const ITEM_META_STYLE = `margin:2px 0 0;font-family:${BRAND.fonts.body};font-size:13px;line-height:18px;color:${BRAND.colors.muted};`;
const ITEM_CELL_STYLE = `padding:12px 0;border-bottom:1px solid ${BRAND.colors.border};vertical-align:top;`;
const ITEM_VALUE_STYLE = `padding:12px 0 12px 16px;border-bottom:1px solid ${BRAND.colors.border};vertical-align:top;font-family:${BRAND.fonts.body};font-size:14px;line-height:20px;font-weight:600;color:${BRAND.colors.foreground};text-align:right;white-space:nowrap;`;
const DETAIL_VALUE_STYLE = `padding:8px 0;font-family:${BRAND.fonts.body};font-size:14px;font-weight:600;color:${BRAND.colors.foreground};text-align:right;border-bottom:1px solid ${BRAND.colors.border};`;

const RENDERERS: BlockRenderers = {
  paragraph: {
    html: (block) => html`<p style="${PARAGRAPH_STYLE}">${block.text}</p>`,
    text: (block) => block.text,
  },
  code: {
    html: (block) =>
      html`<div style="margin:8px 0 24px;text-align:center;">
        <p style="${CAPTION_STYLE}">${block.caption}</p>
        <span style="${CODE_STYLE}">${block.value}</span>
      </div>`,
    text: (block) => `${block.caption}: ${block.value}`,
  },
  button: {
    html: (block) =>
      html`<div style="margin:8px 0 24px;text-align:center;">
        <a
          href="${block.url}"
          style="${BUTTON_STYLE}"
          target="_blank"
          rel="noopener"
          >${block.label}</a
        >
      </div>`,
    text: (block) => `${block.label}: ${block.url}`,
  },
  note: {
    html: (block) => html`<p style="${NOTE_STYLE}">${block.text}</p>`,
    text: (block) => block.text,
  },
  details: {
    html: (block) =>
      html`<table
        role="presentation"
        width="100%"
        cellpadding="0"
        cellspacing="0"
        style="margin:0 0 24px;border-collapse:collapse;"
      >
        ${block.rows.map(
          (row) =>
            html`<tr>
              <td style="${DETAIL_LABEL_STYLE}">${row.label}</td>
              <td style="${DETAIL_VALUE_STYLE}">${row.value}</td>
            </tr>`,
        )}
      </table>`,
    text: (block) =>
      block.rows.map((row) => `${row.label}: ${row.value}`).join('\n'),
  },
  items: {
    html: (block) =>
      html`<table
        role="presentation"
        width="100%"
        cellpadding="0"
        cellspacing="0"
        style="margin:0 0 8px;border-collapse:collapse;"
      >
        ${block.rows.map(
          (row) =>
            html`<tr>
              <td style="${ITEM_CELL_STYLE}">
                <p style="${ITEM_NAME_STYLE}">${row.name}</p>
                <p style="${ITEM_META_STYLE}">${row.meta}</p>
              </td>
              <td style="${ITEM_VALUE_STYLE}">${row.value}</td>
            </tr>`,
        )}
      </table>`,
    text: (block) =>
      block.rows
        .map((row) => `${row.name} (${row.meta}) — ${row.value}`)
        .join('\n'),
  },
};

function rendererFor<TBlock extends EmailBlock>(
  block: TBlock,
): BlockRenderer<TBlock> {
  return RENDERERS[block.kind] as unknown as BlockRenderer<TBlock>;
}

export function renderBlockHtml(block: EmailBlock): SafeHtml {
  return rendererFor(block).html(block);
}

export function renderBlockText(block: EmailBlock): string {
  return rendererFor(block).text(block);
}
