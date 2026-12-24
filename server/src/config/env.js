import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

export const SERVER_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const HEX_SECRET_PATTERN = /^[0-9a-f]{64,}$/i;
const DURATION_PATTERN = /^[1-9]\d*(?:m|h|d)$/;
const MONGO_URI_PATTERN = /^mongodb(?:\+srv)?:\/\/[^\s]+$/i;

function positiveInteger(label, { min = 1, max = Number.MAX_SAFE_INTEGER } = {}) {
  return z.coerce
    .number({ error: `${label} must be a number` })
    .int(`${label} must be an integer`)
    .min(min, `${label} must be at least ${min}`)
    .max(max, `${label} must be at most ${max}`);
}

function emptyToUndefined(schema) {
  return z.preprocess((value) => {
    if (typeof value === 'string' && value.trim() === '') return undefined;
    return value;
  }, schema);
}

export function extractDatabaseName(uri) {
  if (typeof uri !== 'string') return '';
  const withoutQuery = uri.split('?')[0];
  const withoutScheme = withoutQuery.replace(/^mongodb(?:\+srv)?:\/\//i, '');
  const slashIndex = withoutScheme.indexOf('/');
  if (slashIndex === -1) return '';
  return decodeURIComponent(withoutScheme.slice(slashIndex + 1));
}

function isValidMongoUri(uri) {
  if (!MONGO_URI_PATTERN.test(uri)) return false;
  if (!extractDatabaseName(uri)) return false;
  try {
    const parsed = new URL(uri);
    return Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

const optionalAdminName = emptyToUndefined(z.string().trim().min(2).max(80).optional());
const optionalAdminEmail = z.preprocess((value) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}, z.email('ADMIN_EMAIL must be a valid email address').max(254).optional());
const optionalAdminPassword = emptyToUndefined(
  z.string().min(12, 'ADMIN_PASSWORD must be at least 12 characters').max(128).optional(),
);

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test'], {
      error: 'NODE_ENV must be one of: development, production, test',
    }),
    PORT: positiveInteger('PORT', { min: 1, max: 65535 }),
    MONGODB_URI: z
      .string({ error: 'MONGODB_URI is required' })
      .trim()
      .min(1, 'MONGODB_URI is required')
      .refine(isValidMongoUri, {
        message:
          'MONGODB_URI must be a valid mongodb:// or mongodb+srv:// connection string including a database name',
      }),
    JWT_SECRET: z
      .string({ error: 'JWT_SECRET is required' })
      .regex(
        HEX_SECRET_PATTERN,
        'JWT_SECRET must be at least 64 hexadecimal characters (32 random bytes)',
      ),
    JWT_EXPIRES_IN: z
      .string()
      .regex(DURATION_PATTERN, 'JWT_EXPIRES_IN must look like 1d, 12h, or 30m')
      .default('1d'),
    UPLOAD_DIR: z.string().trim().min(1, 'UPLOAD_DIR cannot be empty').default('uploads/resumes'),
    MAX_RESUME_MB: positiveInteger('MAX_RESUME_MB', { min: 1, max: 20 }).default(5),
    AUTH_RATE_LIMIT_MAX: positiveInteger('AUTH_RATE_LIMIT_MAX', { min: 1, max: 100000 }).default(
      20,
    ),
    API_RATE_LIMIT_MAX: positiveInteger('API_RATE_LIMIT_MAX', { min: 1, max: 100000 }).default(300),
    RATE_LIMIT_WINDOW_MINUTES: positiveInteger('RATE_LIMIT_WINDOW_MINUTES', {
      min: 1,
      max: 1440,
    }).default(15),
    TRUST_PROXY: z.coerce
      .number({ error: 'TRUST_PROXY must be a number of proxy hops (0-10)' })
      .int('TRUST_PROXY must be an integer')
      .min(0, 'TRUST_PROXY must be between 0 and 10')
      .max(10, 'TRUST_PROXY must be between 0 and 10')
      .default(0),
    ADMIN_NAME: optionalAdminName,
    ADMIN_EMAIL: optionalAdminEmail,
    ADMIN_PASSWORD: optionalAdminPassword,
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === 'test' && !extractDatabaseName(env.MONGODB_URI).endsWith('_test')) {
      ctx.addIssue({
        code: 'custom',
        path: ['MONGODB_URI'],
        message: 'MONGODB_URI must point to a database whose name ends with _test in test mode',
      });
    }
  })
  .transform((env) => {
    const uploadPath = env.UPLOAD_DIR;
    const uploadDir = path.isAbsolute(uploadPath)
      ? uploadPath
      : path.resolve(SERVER_ROOT, uploadPath);

    return Object.freeze({
      nodeEnv: env.NODE_ENV,
      port: env.PORT,
      mongodbUri: env.MONGODB_URI,
      jwtSecret: env.JWT_SECRET,
      jwtExpiresIn: env.JWT_EXPIRES_IN,
      uploadDir,
      uploadDirSetting: uploadPath,
      maxResumeMb: env.MAX_RESUME_MB,
      authRateLimitMax: env.AUTH_RATE_LIMIT_MAX,
      apiRateLimitMax: env.API_RATE_LIMIT_MAX,
      rateLimitWindowMinutes: env.RATE_LIMIT_WINDOW_MINUTES,
      trustProxy: env.TRUST_PROXY,
      admin: Object.freeze({
        name: env.ADMIN_NAME ?? null,
        email: env.ADMIN_EMAIL ? env.ADMIN_EMAIL.toLowerCase() : null,
        password: env.ADMIN_PASSWORD ?? null,
      }),
    });
  });

export class EnvValidationError extends Error {
  constructor(issues) {
    const lines = issues.map((issue) => `${issue.field}: ${issue.message}`);
    super(`Invalid environment configuration:\n${lines.join('\n')}`);
    this.name = 'EnvValidationError';
    this.issues = issues;
  }
}

export function formatEnvIssues(zodError) {
  return zodError.issues.map((issue) => ({
    field: issue.path.join('.') || 'environment',
    message: issue.message,
  }));
}

/**
 * Validate an environment-like object and return the typed server configuration.
 * Throws EnvValidationError without echoing secret values.
 */
export function loadEnv(source = process.env) {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    throw new EnvValidationError(formatEnvIssues(parsed.error));
  }
  return parsed.data;
}

/**
 * Load `.env` (or `.env.test` when NODE_ENV=test) without overriding real environment variables.
 */
export function loadDotenv(mode = process.env.NODE_ENV ?? 'development') {
  const fileName = mode === 'test' ? '.env.test' : '.env';
  dotenv.config({
    path: path.join(SERVER_ROOT, fileName),
    override: false,
    quiet: true,
  });
}
