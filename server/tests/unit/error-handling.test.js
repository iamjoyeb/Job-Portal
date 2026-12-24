import { describe, expect, it, vi } from 'vitest';
import { ZodError, z } from 'zod';
import { AppError } from '../../src/lib/app-error.js';
import { createErrorHandler } from '../../src/middleware/error-handler.js';
import { requireJson } from '../../src/middleware/require-json.js';

function createResponse() {
  const headers = {};
  const response = {
    headersSent: false,
    statusCode: 200,
    body: null,
    locals: {},
    setHeader(name, value) {
      headers[name.toLowerCase()] = value;
    },
    status(code) {
      response.statusCode = code;
      return response;
    },
    json(payload) {
      response.body = payload;
      return response;
    },
    headers,
  };
  return response;
}

function createRequest(overrides = {}) {
  return {
    id: 'request-123',
    method: 'POST',
    originalUrl: '/api/v1/example?secret=value',
    ...overrides,
  };
}

function runErrorHandler(error, { logger = { error: vi.fn() }, req = createRequest() } = {}) {
  const response = createResponse();
  const next = vi.fn();
  createErrorHandler({ logger })(error, req, response, next);
  return { response, next, logger };
}

describe('createErrorHandler', () => {
  it('maps AppError instances and optional details into the error envelope', () => {
    const { response, next } = runErrorHandler(
      new AppError(409, 'EXAMPLE_CONFLICT', 'Something conflicts.', [{ field: 'name' }]),
    );

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(409);
    expect(response.body).toEqual({
      error: {
        code: 'EXAMPLE_CONFLICT',
        message: 'Something conflicts.',
        details: [{ field: 'name' }],
      },
    });
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.locals.errorCode).toBe('EXAMPLE_CONFLICT');
  });

  it('maps Zod errors to 422 VALIDATION_ERROR with field details', () => {
    let zodError;
    try {
      z.object({ email: z.email() }).parse({ email: 'not-an-email' });
    } catch (error) {
      zodError = error;
    }
    expect(zodError).toBeInstanceOf(ZodError);

    const { response } = runErrorHandler(zodError);

    expect(response.statusCode).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual([expect.objectContaining({ field: 'email' })]);
  });

  it('hides unexpected error details from clients and logs the stack server-side without query strings', () => {
    const logger = { error: vi.fn() };
    const internalError = new Error('database password was secret-value');
    const { response } = runErrorHandler(internalError, { logger });

    expect(response.statusCode).toBe(500);
    expect(response.body).toEqual({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Something went wrong on our side. Please try again.',
      },
    });
    expect(JSON.stringify(response.body)).not.toContain('secret-value');
    expect(logger.error).toHaveBeenCalledTimes(1);

    const logged = JSON.parse(logger.error.mock.calls[0][0]);
    expect(logged.path).toBe('/api/v1/example');
    expect(logged.requestId).toBe('request-123');
    expect(logged.stack).toContain('secret-value');
    expect(logger.error.mock.calls[0][0]).not.toContain('?secret=value');
  });

  it('delegates to Express when headers were already sent', () => {
    const error = new Error('late failure');
    const response = createResponse();
    response.headersSent = true;
    const next = vi.fn();

    createErrorHandler({ logger: { error: vi.fn() } })(error, createRequest(), response, next);

    expect(next).toHaveBeenCalledWith(error);
  });
});

describe('requireJson', () => {
  it('accepts application/json requests including charset parameters', () => {
    const next = vi.fn();
    requireJson({ is: () => 'application/json' }, {}, next);
    expect(next).toHaveBeenCalledWith();
  });

  it('rejects other content types with 415 UNSUPPORTED_MEDIA_TYPE', () => {
    const next = vi.fn();
    requireJson({ is: () => false }, {}, next);
    const error = next.mock.calls[0][0];
    expect(error).toBeInstanceOf(AppError);
    expect(error.status).toBe(415);
    expect(error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
  });
});
