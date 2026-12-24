export function createRequestLogger({ enabled = true, logger = console } = {}) {
  return function requestLogger(req, res, next) {
    if (!enabled) {
      next();
      return;
    }

    const startedAt = process.hrtime.bigint();

    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
      const path = (req.originalUrl || req.url || '').split('?')[0];
      const entry = {
        level: 'info',
        type: 'request',
        requestId: req.id,
        method: req.method,
        path,
        status: res.statusCode,
        durationMs: Math.round(durationMs),
      };
      if (res.locals.errorCode) entry.errorCode = res.locals.errorCode;
      logger.info(JSON.stringify(entry));
    });

    next();
  };
}
