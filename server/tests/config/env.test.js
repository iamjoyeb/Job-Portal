import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  EnvValidationError,
  SERVER_ROOT,
  extractDatabaseName,
  loadEnv,
} from '../../src/config/env.js';
import { TEST_JWT_SECRET, makeEnv } from '../helpers/env.js';

describe('environment validation', () => {
  it('parses a valid environment and applies documented defaults', () => {
    const config = loadEnv(
      makeEnv({
        JWT_EXPIRES_IN: undefined,
        UPLOAD_DIR: undefined,
        MAX_RESUME_MB: undefined,
        AUTH_RATE_LIMIT_MAX: undefined,
        API_RATE_LIMIT_MAX: undefined,
        RATE_LIMIT_WINDOW_MINUTES: undefined,
        TRUST_PROXY: undefined,
      }),
    );

    expect(config.nodeEnv).toBe('test');
    expect(config.port).toBe(5001);
    expect(config.jwtExpiresIn).toBe('1d');
    expect(config.maxResumeMb).toBe(5);
    expect(config.uploadDirSetting).toBe('uploads/resumes');
    expect(config.authRateLimitMax).toBe(20);
    expect(config.apiRateLimitMax).toBe(300);
    expect(config.rateLimitWindowMinutes).toBe(15);
    expect(config.trustProxy).toBe(0);
    expect(config.admin).toEqual({ name: null, email: null, password: null });
    expect(Object.isFrozen(config)).toBe(true);
    expect(Object.isFrozen(config.admin)).toBe(true);
  });

  it('resolves relative upload paths from the server root and keeps absolute paths', () => {
    const relative = loadEnv(makeEnv({ UPLOAD_DIR: 'uploads/resumes' }));
    expect(relative.uploadDir).toBe(path.resolve(SERVER_ROOT, 'uploads/resumes'));

    const absolutePath = path.resolve(SERVER_ROOT, 'tests/.tmp/absolute-uploads');
    const absolute = loadEnv(makeEnv({ UPLOAD_DIR: absolutePath }));
    expect(absolute.uploadDir).toBe(absolutePath);
  });

  it('normalizes optional admin settings and trims values', () => {
    const config = loadEnv(
      makeEnv({
        ADMIN_NAME: '  JobConnect Admin  ',
        ADMIN_EMAIL: '  ADMIN@JobConnect.Local ',
        ADMIN_PASSWORD: 'StrongPassw0rd!',
      }),
    );

    expect(config.admin).toEqual({
      name: 'JobConnect Admin',
      email: 'admin@jobconnect.local',
      password: 'StrongPassw0rd!',
    });
  });

  it('accepts a local connection string with credentials and an SRV connection string', () => {
    const local = loadEnv(
      makeEnv({
        MONGODB_URI: 'mongodb://dev:secret@127.0.0.1:27017/jobconnect_test?authSource=admin',
      }),
    );
    expect(local.mongodbUri).toContain('jobconnect_test');

    const atlas = loadEnv(
      makeEnv({
        NODE_ENV: 'production',
        MONGODB_URI:
          'mongodb+srv://dev:secret@cluster0.example.mongodb.net/jobconnect?retryWrites=true&w=majority',
      }),
    );
    expect(atlas.nodeEnv).toBe('production');
  });

  it('fails fast when required variables are missing', () => {
    expect(() => loadEnv({})).toThrow(EnvValidationError);

    try {
      loadEnv({});
      expect.unreachable('loadEnv should throw');
    } catch (error) {
      expect(error).toBeInstanceOf(EnvValidationError);
      const fields = error.issues.map((issue) => issue.field);
      expect(fields).toEqual(
        expect.arrayContaining(['NODE_ENV', 'PORT', 'MONGODB_URI', 'JWT_SECRET']),
      );
    }
  });

  it.each([
    ['invalid NODE_ENV', { NODE_ENV: 'staging' }, 'NODE_ENV'],
    ['non-numeric PORT', { PORT: 'abc' }, 'PORT'],
    ['PORT below range', { PORT: '0' }, 'PORT'],
    ['PORT above range', { PORT: '70000' }, 'PORT'],
    ['non-integer PORT', { PORT: '5000.5' }, 'PORT'],
    ['missing database name', { MONGODB_URI: 'mongodb://127.0.0.1:27017' }, 'MONGODB_URI'],
    ['empty database name', { MONGODB_URI: 'mongodb://127.0.0.1:27017/' }, 'MONGODB_URI'],
    [
      'unsupported scheme',
      { MONGODB_URI: 'http://127.0.0.1:27017/jobconnect_test' },
      'MONGODB_URI',
    ],
    ['malformed URI', { MONGODB_URI: 'mongodb://:bad@/jobconnect_test' }, 'MONGODB_URI'],
    ['short JWT secret', { JWT_SECRET: 'abcd'.repeat(15) }, 'JWT_SECRET'],
    ['non-hex JWT secret', { JWT_SECRET: 'z'.repeat(64) }, 'JWT_SECRET'],
    ['bad JWT expiry', { JWT_EXPIRES_IN: 'forever' }, 'JWT_EXPIRES_IN'],
    ['zero JWT expiry', { JWT_EXPIRES_IN: '0d' }, 'JWT_EXPIRES_IN'],
    ['MAX_RESUME_MB above limit', { MAX_RESUME_MB: '21' }, 'MAX_RESUME_MB'],
    ['TRUST_PROXY above limit', { TRUST_PROXY: '11' }, 'TRUST_PROXY'],
    ['negative TRUST_PROXY', { TRUST_PROXY: '-1' }, 'TRUST_PROXY'],
    ['empty UPLOAD_DIR', { UPLOAD_DIR: '   ' }, 'UPLOAD_DIR'],
  ])('rejects %s', (_label, overrides, field) => {
    try {
      loadEnv(makeEnv(overrides));
      expect.unreachable('loadEnv should throw');
    } catch (error) {
      expect(error).toBeInstanceOf(EnvValidationError);
      expect(error.issues.map((issue) => issue.field)).toContain(field);
    }
  });

  it('refuses a non-_test database when NODE_ENV=test', () => {
    expect(() => loadEnv(makeEnv({ MONGODB_URI: 'mongodb://127.0.0.1:27017/jobconnect' }))).toThrow(
      /ends with _test/,
    );

    expect(() =>
      loadEnv(
        makeEnv({
          NODE_ENV: 'development',
          MONGODB_URI: 'mongodb://127.0.0.1:27017/jobconnect',
        }),
      ),
    ).not.toThrow();
  });

  it('does not echo secret values in validation messages', () => {
    const weakSecret = 'not-a-valid-secret-value';
    try {
      loadEnv(makeEnv({ JWT_SECRET: weakSecret }));
      expect.unreachable('loadEnv should throw');
    } catch (error) {
      expect(error.message).toContain('JWT_SECRET');
      expect(error.message).not.toContain(weakSecret);
      expect(error.message).not.toContain(TEST_JWT_SECRET);
    }
  });

  it('extracts database names from connection strings', () => {
    expect(extractDatabaseName('mongodb://127.0.0.1:27017/jobconnect_test?retryWrites=true')).toBe(
      'jobconnect_test',
    );
    expect(extractDatabaseName('mongodb+srv://user:pass@cluster.example.net/jobconnect')).toBe(
      'jobconnect',
    );
    expect(extractDatabaseName('mongodb://127.0.0.1:27017')).toBe('');
    expect(extractDatabaseName(undefined)).toBe('');
  });
});
