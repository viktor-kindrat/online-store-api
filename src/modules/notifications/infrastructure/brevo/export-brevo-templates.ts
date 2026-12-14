import { ConfigService } from '@nestjs/config';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Env } from '../../../../infrastructure/config/env.schema.js';
import { StoreLinks } from '../links/store-links.js';
import { BrandedEmailLayout } from '../templates/branded-email.layout.js';
import {
  BREVO_STORE_URL_PLACEHOLDER,
  brevoTemplateDrafts,
} from './brevo-templates.js';

const OUTPUT_DIR = process.argv[2] ?? 'storage/brevo-templates';

function exportBrevoTemplates(): void {
  const config = new ConfigService<Env, true>({
    WEB_PUBLIC_URL: BREVO_STORE_URL_PLACEHOLDER,
  });
  const layout = new BrandedEmailLayout(new StoreLinks(config));
  mkdirSync(OUTPUT_DIR, { recursive: true });
  for (const draft of brevoTemplateDrafts(layout)) {
    writeFileSync(
      join(OUTPUT_DIR, `${draft.name}.html`),
      String(draft.content.html),
    );
    writeFileSync(
      join(OUTPUT_DIR, `${draft.name}.subject.txt`),
      draft.content.subject,
    );
    process.stdout.write(`${draft.name}: ${draft.content.subject}\n`);
  }
}

exportBrevoTemplates();
