import { rateLimit } from 'express-rate-limit';

/**
 * Create a JSON-envelope rate limiter with a Retry-After header.
 */
export function createRateLimiter({
  windowMinutes,
  limit,
  message = 'Too many requests. Please try again later.',
}) {
  const windowMs = windowMinutes * 60 * 1000;

  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res, _next, options) => {
      const resetTime = req.rateLimit?.resetTime;
      const retryAfterSeconds = resetTime
        ? Math.max(1, Math.ceil((resetTime.getTime() - Date.now()) / 1000))
        : Math.max(1, Math.ceil(windowMs / 1000));

      res.locals.errorCode = 'RATE_LIMITED';
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.status(options.statusCode).json({
        error: {
          code: 'RATE_LIMITED',
          message,
        },
      });
    },
  });
}
