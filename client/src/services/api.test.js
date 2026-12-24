import { describe, expect, it } from 'vitest';
import api, { API_BASE_URL, ApiError, fetchHealth, normalizeApiError } from './api.js';

describe('API client foundation', () => {
  it('uses the same-origin versioned base URL and sends credentials', () => {
    expect(API_BASE_URL).toBe('/api/v1');
    expect(api.defaults.baseURL).toBe('/api/v1');
    expect(api.defaults.withCredentials).toBe(true);
    expect(api.defaults.headers.Accept).toBe('application/json');
  });

  it('normalizes the documented API error envelope', () => {
    const normalized = normalizeApiError({
      response: {
        status: 422,
        data: {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Please correct the highlighted fields.',
            details: [{ field: 'email', message: 'Enter a valid email address.' }],
          },
        },
      },
    });

    expect(normalized).toBeInstanceOf(ApiError);
    expect(normalized).toMatchObject({
      status: 422,
      code: 'VALIDATION_ERROR',
      message: 'Please correct the highlighted fields.',
      details: [{ field: 'email', message: 'Enter a valid email address.' }],
      isNetworkError: false,
      isTimeout: false,
      isCancelled: false,
    });
  });

  it('uses safe fallbacks for non-envelope server errors', () => {
    const serverError = normalizeApiError({
      response: { status: 502, data: '<html>Bad gateway</html>' },
    });
    expect(serverError).toMatchObject({
      status: 502,
      code: 'SERVER_ERROR',
      message: 'Something went wrong on our side. Please try again.',
    });

    const clientError = normalizeApiError({ response: { status: 400, data: {} } });
    expect(clientError).toMatchObject({
      status: 400,
      code: 'REQUEST_FAILED',
    });
    expect(clientError.details).toBeUndefined();
  });

  it('normalizes network failures, timeouts, and cancellations', () => {
    expect(normalizeApiError(new Error('socket hang up'))).toMatchObject({
      status: null,
      code: 'NETWORK_ERROR',
      isNetworkError: true,
    });

    expect(normalizeApiError({ code: 'ECONNABORTED' })).toMatchObject({
      code: 'REQUEST_TIMEOUT',
      isTimeout: true,
    });

    expect(normalizeApiError({ code: 'ERR_CANCELED' })).toMatchObject({
      code: 'REQUEST_CANCELLED',
      isCancelled: true,
    });
  });

  it('rejects adapter failures through the response interceptor as ApiError', async () => {
    const rejection = {
      response: {
        status: 503,
        data: {
          error: { code: 'SERVICE_UNAVAILABLE', message: 'Database unavailable' },
        },
      },
    };

    await expect(
      api.get('/health', {
        adapter: () => Promise.reject(rejection),
      }),
    ).rejects.toMatchObject({
      name: 'ApiError',
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Database unavailable',
    });
  });

  it('unwraps the standard data envelope in the health helper', async () => {
    const client = api;
    const originalAdapter = client.defaults.adapter;
    client.defaults.adapter = async (config) => ({
      data: { data: { status: 'ok', database: 'connected' } },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    });

    try {
      await expect(fetchHealth()).resolves.toEqual({
        status: 'ok',
        database: 'connected',
      });
    } finally {
      client.defaults.adapter = originalAdapter;
    }
  });
});
