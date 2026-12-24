import { loadEnv } from '../../src/config/env.js';

export const TEST_JWT_SECRET = 'a1b2c3d4e5f6'.repeat(6);

export function makeEnv(overrides = {}) {
  return {
    NODE_ENV: 'test',
    PORT: '5001',
    MONGODB_URI: 'mongodb://127.0.0.1:27017/jobconnect_test',
    JWT_SECRET: TEST_JWT_SECRET,
    JWT_EXPIRES_IN: '1d',
    UPLOAD_DIR: 'tests/.tmp/uploads',
    MAX_RESUME_MB: '5',
    AUTH_RATE_LIMIT_MAX: '1000',
    API_RATE_LIMIT_MAX: '1000',
    RATE_LIMIT_WINDOW_MINUTES: '15',
    TRUST_PROXY: '0',
    ...overrides,
  };
}

export function makeConfig(overrides = {}) {
  return loadEnv(makeEnv(overrides));
}
