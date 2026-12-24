import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { makeConfig } from '../helpers/env.js';

function buildApp({ database = 'connected', env = {} } = {}) {
  return createApp({
    config: makeConfig(env),
    getDatabaseStatus: () => database,
    logger: { info() {}, warn() {}, error() {} },
  });
}

describe('GET /api/v1/health', () => {
  it('returns the documented healthy envelope with baseline security headers', async () => {
    const response = await request(buildApp()).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toEqual({ data: { status: 'ok', database: 'connected' } });
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.headers['x-powered-by']).toBeUndefined();
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-frame-options']).toBe('DENY');
    expect(response.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(response.headers['cross-origin-opener-policy']).toBe('same-origin');
    expect(response.headers['permissions-policy']).toBe('camera=(), microphone=(), geolocation=()');
    expect(response.headers['content-security-policy']).toContain("default-src 'self'");
    expect(response.headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(response.headers['x-request-id']).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
  });

  it('returns 503 SERVICE_UNAVAILABLE without leaking internals when MongoDB is disconnected', async () => {
    const response = await request(buildApp({ database: 'disconnected' })).get('/api/v1/health');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      error: { code: 'SERVICE_UNAVAILABLE', message: 'Database unavailable' },
    });
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.text).not.toMatch(/stack|mongo|mongodb/i);
  });

  it('is not rate limited while other API routes use the general limiter', async () => {
    const app = buildApp({ env: { API_RATE_LIMIT_MAX: '2' } });

    await request(app).get('/api/v1/health').expect(200);
    await request(app).get('/api/v1/health').expect(200);
    await request(app).get('/api/v1/health').expect(200);

    const firstMiss = await request(app).get('/api/v1/not-a-route');
    expect(firstMiss.status).toBe(404);
    expect(firstMiss.body.error.code).toBe('NOT_FOUND');

    const secondMiss = await request(app).get('/api/v1/not-a-route');
    expect(secondMiss.status).toBe(404);

    const limited = await request(app).get('/api/v1/health');
    expect(limited.status).toBe(200);

    const blocked = await request(app).get('/api/v1/not-a-route');
    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please try again later.',
      },
    });
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
    expect(blocked.headers['ratelimit']).toBeDefined();
  });
});
