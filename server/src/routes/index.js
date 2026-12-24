import { Router } from 'express';
import { createHealthRouter } from './health.routes.js';
import { notFound } from '../middleware/not-found.js';
import { createRateLimiter } from '../middleware/rate-limit.js';

/**
 * Builds the `/api/v1` router.
 * Health is public and not rate limited; every other API route sits behind the general limiter.
 */
export function createApiRouter({ config, getDatabaseStatus }) {
  const router = Router();

  router.use('/health', createHealthRouter({ getDatabaseStatus }));

  router.use(
    createRateLimiter({
      windowMinutes: config.rateLimitWindowMinutes,
      limit: config.apiRateLimitMax,
    }),
  );

  // Feature routers (auth, profiles, companies, jobs, saved jobs, applications, admin) mount here.

  router.use(notFound);

  return router;
}
