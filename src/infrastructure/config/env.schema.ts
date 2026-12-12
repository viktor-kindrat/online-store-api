import { z } from 'zod';

const booleanFromString = z
  .enum(['true', 'false'])
  .transform((value) => value === 'true');

const WAYFORPAY_SETTINGS = [
  'WAYFORPAY_MERCHANT_ACCOUNT',
  'WAYFORPAY_SECRET_KEY',
  'WAYFORPAY_DOMAIN',
] as const;

const baseEnvSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  DATABASE_HOST: z.string().min(1),
  DATABASE_PORT: z.coerce.number().int().positive().default(5432),
  DATABASE_USER: z.string().min(1),
  DATABASE_PASSWORD: z.string().min(1),
  DATABASE_NAME: z.string().min(1),
  DATABASE_SSL: booleanFromString.default(false),
  DATABASE_LOGGING: booleanFromString.default(false),
  JWT_ACCESS_SECRET: z.string().min(16),
  JWT_ACCESS_TTL: z.string().min(1).default('900s'),
  REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(7),
  REDIS_URL: z.string().optional(),
  CATALOG_CACHE_TTL: z.coerce.number().int().positive().default(120),
  CATALOG_CATEGORIES_TTL: z.coerce.number().int().positive().default(300),
  STORAGE_DIR: z.string().min(1).default('storage/uploads'),
  STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
  S3_BUCKET: z.string().optional(),
  AWS_REGION: z.string().min(1).default('eu-central-1'),
  S3_ENDPOINT: z.string().optional(),
  S3_FORCE_PATH_STYLE: booleanFromString.default(false),
  MEDIA_PUBLIC_BASE_URL: z.string().optional(),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:3000'),
  BODY_LIMIT: z.string().min(1).default('256kb'),
  PAYMENT_PROVIDER: z.string().min(1).default('mock'),
  WAYFORPAY_MERCHANT_ACCOUNT: z.string().optional(),
  WAYFORPAY_SECRET_KEY: z.string().optional(),
  WAYFORPAY_DOMAIN: z.string().optional(),
  PUBLIC_API_URL: z.string().min(1).default('http://localhost:3000'),
  WEB_PUBLIC_URL: z.string().min(1).default('http://localhost:3000'),
  MAIL_TRANSPORT: z.enum(['log', 'file', 'memory', 'smtp', 'ses']).default('log'),
  MAIL_FROM_ADDRESS: z.string().email().default('no-reply@mh.khvis.dev'),
  MAIL_FROM_NAME: z.string().min(1).default('M&H'),
  MAIL_FILE_DIR: z.string().min(1).default('storage/mail'),
  SMTP_URL: z.string().optional(),
  MAIL_TEMPLATE_SOURCE: z.enum(['local', 'brevo']).default('local'),
  BREVO_API_KEY: z.string().optional(),
  BREVO_EMAIL_VERIFICATION_TEMPLATE_ID: z.coerce.number().int().positive().optional(),
  EMAIL_VERIFICATION_FIXED_CODE: z
    .string()
    .regex(/^\d{6}$/)
    .optional(),
});

export const envSchema = baseEnvSchema.superRefine((env, context) => {
  if (env.PAYMENT_PROVIDER !== 'wayforpay') {
    return;
  }
  for (const setting of WAYFORPAY_SETTINGS) {
    if (!env[setting]?.trim()) {
      context.addIssue({
        code: 'custom',
        path: [setting],
        message: `${setting} is required when PAYMENT_PROVIDER is wayforpay`,
      });
    }
  }
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  return envSchema.parse(config);
}
