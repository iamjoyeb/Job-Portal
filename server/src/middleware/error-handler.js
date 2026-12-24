import { AppError } from '../lib/app-error.js';

function formatZodIssues(issues) {
  return issues.map((issue) => ({
    field: issue.path?.length ? issue.path.join('.') : 'request',
    message: issue.message,
  }));
}

/**
 * Convert known errors into the standard API error envelope.
 * Unexpected errors are logged server-side and never exposed to clients.
 */
export function createErrorHandler({ logger = console } = {}) {
  return function errorHandler(err, req, res, next) {
    if (res.headersSent) {
      next(err);
      return;
    }

    let status = 500;
    let code = 'INTERNAL_ERROR';
    let message = 'Something went wrong on our side. Please try again.';
    let details;
    let isUnexpected = false;

    if (err instanceof AppError) {
      status = err.status;
      code = err.code;
      message = err.message;
      details = err.details;
    } else if (err?.name === 'ZodError' && Array.isArray(err.issues)) {
      status = 422;
      code = 'VALIDATION_ERROR';
      message = 'Please correct the highlighted fields.';
      details = formatZodIssues(err.issues);
    } else if (err?.type === 'entity.parse.failed') {
      status = 400;
      code = 'MALFORMED_JSON';
      message = 'Request body is not valid JSON.';
    } else if (err?.type === 'entity.too.large' || err?.status === 413) {
      status = 413;
      code = 'PAYLOAD_TOO_LARGE';
      message = 'Request body is too large.';
    } else if (err?.name === 'MulterError') {
      if (err.code === 'LIMIT_FILE_SIZE') {
        status = 413;
        code = 'FILE_TOO_LARGE';
        message = 'Resume must be 5 MB or smaller.';
      } else {
        status = 400;
        code = 'UPLOAD_FAILED';
        message = 'The upload could not be processed. Please try again.';
      }
    } else {
      isUnexpected = true;
    }

    if (isUnexpected) {
      const path = (req.originalUrl || req.url || '').split('?')[0];
      logger.error?.(
        JSON.stringify({
          level: 'error',
          type: 'unhandled_error',
          requestId: req.id ?? null,
          method: req.method,
          path,
          name: err?.name ?? 'Error',
          message: err?.message ?? 'Unknown error',
          stack: err?.stack ?? null,
        }),
      );
    }

    res.locals.errorCode = code;
    res.setHeader('Cache-Control', 'no-store');

    const error = { code, message };
    if (details !== undefined) error.details = details;

    res.status(status).json({ error });
  };
}
