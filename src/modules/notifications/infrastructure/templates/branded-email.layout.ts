import { Injectable } from '@nestjs/common';
import { html, type MailContent } from '@nestjs/mail';
import { StoreLinks } from '../links/store-links.js';
import { EMAIL_BRAND as BRAND } from './brand.js';
import type { BrandedEmailContent } from './email-block.js';
import { renderBlockHtml, renderBlockText } from './email-block.renderers.js';

const TEXT_SEPARATOR = '\n\n';

@Injectable()
export class BrandedEmailLayout {
  constructor(private readonly links: StoreLinks) {}

  render(content: BrandedEmailContent): MailContent {
    return {
      subject: content.subject,
      html: this.renderHtml(content),
      text: this.renderText(content),
    };
  }

  private renderHtml(content: BrandedEmailContent): string {
    return html`<!DOCTYPE html>
      <html lang="uk">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta name="color-scheme" content="light" />
          <title>${content.subject}</title>
        </head>
        <body style="margin:0;padding:0;background:${BRAND.colors.canvas};">
          <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
            ${content.preheader}
          </div>
          <table
            role="presentation"
            width="100%"
            cellpadding="0"
            cellspacing="0"
            style="background:${BRAND.colors.canvas};"
          >
            <tr>
              <td align="center" style="padding:32px 16px;">
                <table
                  role="presentation"
                  width="100%"
                  cellpadding="0"
                  cellspacing="0"
                  style="max-width:${BRAND.contentWidthPx}px;background:${BRAND.colors.surface};border:1px solid ${BRAND.colors.border};border-radius:16px;overflow:hidden;"
                >
                  <tr>
                    <td
                      style="height:4px;background:${BRAND.colors.accent};font-size:0;line-height:0;"
                    >
                      &nbsp;
                    </td>
                  </tr>
                  <tr>
                    <td align="center" style="padding:28px 40px 8px;">
                      <a
                        href="${this.links.home}"
                        target="_blank"
                        rel="noopener"
                      >
                        <img
                          src="${this.links.logo}"
                          width="${BRAND.logoSizePx}"
                          height="${BRAND.logoSizePx}"
                          alt="${BRAND.name}"
                          style="display:block;border:0;"
                        />
                      </a>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:8px 40px 32px;">
                      <h1
                        style="margin:0 0 20px;font-family:${BRAND.fonts.display};font-size:26px;line-height:34px;font-weight:600;color:${BRAND.colors.foreground};text-align:center;"
                      >
                        ${content.heading}
                      </h1>
                      <p
                        style="margin:0 0 16px;font-family:${BRAND.fonts.body};font-size:15px;line-height:24px;font-weight:600;color:${BRAND.colors.foreground};"
                      >
                        ${content.greeting}
                      </p>
                      ${content.blocks.map((block) => renderBlockHtml(block))}
                    </td>
                  </tr>
                  <tr>
                    <td
                      style="padding:20px 40px 28px;border-top:1px solid ${BRAND.colors.border};background:${BRAND.colors.canvas};"
                    >
                      <p
                        style="margin:0 0 6px;font-family:${BRAND.fonts.body};font-size:12px;line-height:18px;color:${BRAND.colors.muted};"
                      >
                        ${content.footnote}
                      </p>
                      <p
                        style="margin:0;font-family:${BRAND.fonts.body};font-size:12px;line-height:18px;color:${BRAND.colors.muted};"
                      >
                        <a
                          href="${this.links.home}"
                          target="_blank"
                          rel="noopener"
                          style="color:${BRAND.colors.accent};text-decoration:none;font-weight:600;"
                          >${BRAND.name}</a
                        >
                        · одяг та аксесуари
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>`.value;
  }

  private renderText(content: BrandedEmailContent): string {
    return [
      content.heading,
      content.greeting,
      ...content.blocks.map((block) => renderBlockText(block)),
      '—',
      content.footnote,
      `${BRAND.name} · ${this.links.home}`,
    ].join(TEXT_SEPARATOR);
  }
}
