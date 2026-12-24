import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { makeConfig } from '../helpers/env.js';

const productionEnv = {
  NODE_ENV: 'production',
  MONGODB_URI: 'mongodb://127.0.0.1:27017/jobconnect',
  UPLOAD_DIR: '/var/data/uploads/resumes',
};

describe('production SPA serving', () => {
  let tempDir;
  let app;

  beforeAll(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'jobconnect-spa-'));
    await fs.mkdir(path.join(tempDir, 'assets'), { recursive: true });
    await fs.writeFile(
      path.join(tempDir, 'index.html'),
      '<!doctype html><html lang="en"><body><div id="root"></div></body></html>',
      'utf8',
    );
    await fs.writeFile(path.join(tempDir, 'assets', 'app-abc123.js'), 'console.log("ok");', 'utf8');

    app = createApp({
      config: makeConfig(productionEnv),
      getDatabaseStatus: () => 'connected',
      clientDistDir: tempDir,
      logger: { info() {}, warn() {}, error() {} },
    });
  });

  afterAll(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it('serves the built SPA with no-cache for client-side routes', async () => {
    const response = await request(app).get('/jobs/some-job-id');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/text\/html/);
    expect(response.headers['cache-control']).toBe('no-cache');
    expect(response.text).toContain('<div id="root"></div>');
  });

  it('serves hashed static assets with immutable caching', async () => {
    const response = await request(app).get('/assets/app-abc123.js');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/javascript/);
    expect(response.headers['cache-control']).toBe('public, max-age=31536000, immutable');
  });

  it('keeps unknown API routes as JSON 404s instead of the SPA shell', async () => {
    const versioned = await request(app).get('/api/v1/unknown');
    const unversioned = await request(app).get('/api/unknown');

    for (const response of [versioned, unversioned]) {
      expect(response.status).toBe(404);
      expect(response.headers['content-type']).toMatch(/application\/json/);
      expect(response.body.error.code).toBe('NOT_FOUND');
    }
  });

  it('does not serve the SPA shell for missing asset-like paths', async () => {
    const response = await request(app).get('/assets/missing-chunk.js');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('enables HSTS and upgrade-insecure-requests only in production', async () => {
    const production = await request(app).get('/');
    const development = await request(
      createApp({
        config: makeConfig(),
        getDatabaseStatus: () => 'connected',
        logger: { info() {}, warn() {}, error() {} },
      }),
    ).get('/');

    expect(production.headers['strict-transport-security']).toContain('max-age=15552000');
    expect(production.headers['content-security-policy']).toContain('upgrade-insecure-requests');
    expect(development.headers['strict-transport-security']).toBeUndefined();
    expect(development.headers['content-security-policy']).not.toContain(
      'upgrade-insecure-requests',
    );
  });
});
