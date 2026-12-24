import { Router } from 'express';

export function createHealthRouter({ getDatabaseStatus }) {
  const router = Router();

  router.get('/', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const database = getDatabaseStatus();

    if (database === 'connected') {
      res.status(200).json({
        data: {
          status: 'ok',
          database,
        },
      });
      return;
    }

    res.locals.errorCode = 'SERVICE_UNAVAILABLE';
    res.status(503).json({
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: 'Database unavailable',
      },
    });
  });

  return router;
}
