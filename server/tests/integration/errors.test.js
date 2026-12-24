import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { makeConfig } from '../helpers/env.js';

function buildApp(env = {}) {
  return createApp({
    config: makeConfig(env),
    getDatabaseStatus: () => 'connected',
    logger: { info() {}, warn() {}, error() {} },
  });
}

describe('centralized 404 and error handling', () => {
  it('returns the error envelope for unknown /api/v1 routes', async () => {
    const response = await request(buildApp()).get('/api/v1/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'The requested resource was not found.' },
    });
    expect(response.text).not.toMatch(/stack|Error:/);
  });

  it('returns a JSON 404 for unknown /api paths outside the versioned router', async () => {
    const response = await request(buildApp()).get('/api/legacy/endpoint');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('returns a JSON 404 for unknown non-API routes when no SPA build is served', async () => {
    const response = await request(buildApp()).get('/some-unknown-page');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('maps malformed JSON bodies to 400 MALFORMED_JSON', async () => {
    const response = await request(buildApp())
      .post('/api/v1/does-not-exist')
      .set('Content-Type', 'application/json')
      .send('{"broken":');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('MALFORMED_JSON');
    expect(response.text).not.toMatch(/SyntaxError|position|stack/i);
  });

  it('rejects JSON bodies above the 100 KB limit with 413 PAYLOAD_TOO_LARGE', async () => {
    const oversizedBody = JSON.stringify({ note: 'x'.repeat(110 * 1024) });
    const response = await request(buildApp())
      .post('/api/v1/does-not-exist')
      .set('Content-Type', 'application/json')
      .send(oversizedBody);

    expect(response.status).toBe(413);
    expect(response.body).toEqual({
      error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' },
    });
    expect(response.text).not.toMatch(/stack|limit/i);
  });

  it('sets trust proxy only when configured', () => {
    const appWithoutProxy = buildApp({ TRUST_PROXY: '0' });
    const appWithProxy = buildApp({ TRUST_PROXY: '1' });

    expect(appWithoutProxy.get('trust proxy')).toBe(false);
    expect(appWithProxy.get('trust proxy')).toBe(1);
  });
});
