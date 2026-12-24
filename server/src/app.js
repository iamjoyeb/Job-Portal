import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import { SERVER_ROOT } from './config/env.js';
import { getDatabaseStatus as defaultGetDatabaseStatus } from './config/database.js';
import { requestId } from './middleware/request-id.js';
import { createRequestLogger } from './middleware/request-logger.js';
import { notFound } from './middleware/not-found.js';
import { createErrorHandler } from './middleware/error-handler.js';
import { createApiRouter } from './routes/index.js';

const DEFAULT_CLIENT_DIST = path.resolve(SERVER_ROOT, '../client/dist');

function buildHelmetOptions(nodeEnv) {
  const contentSecurityPolicy = {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:'],
      fontSrc: ["'self'"],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
    },
  };

  if (nodeEnv === 'production') {
    contentSecurityPolicy.directives.upgradeInsecureRequests = [];
  }

  return {
    contentSecurityPolicy,
    crossOriginOpenerPolicy: { policy: 'same-origin' },
    crossOriginResourcePolicy: { policy: 'same-origin' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    xFrameOptions: { action: 'deny' },
    strictTransportSecurity:
      nodeEnv === 'production' ? { maxAge: 15552000, includeSubDomains: false } : false,
  };
}

export function createApp({
  config,
  getDatabaseStatus = defaultGetDatabaseStatus,
  logger = console,
  clientDistDir = DEFAULT_CLIENT_DIST,
} = {}) {
  if (!config) throw new Error('createApp requires a validated config object');

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy > 0 ? config.trustProxy : false);

  app.use(requestId);
  app.use(createRequestLogger({ enabled: config.nodeEnv !== 'test', logger }));
  app.use(helmet(buildHelmetOptions(config.nodeEnv)));
  app.use((req, res, next) => {
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  app.use(express.json({ limit: '100kb', strict: true }));

  app.use('/api/v1', createApiRouter({ config, getDatabaseStatus }));
  app.use('/api', notFound);

  const indexFile = path.join(clientDistDir, 'index.html');
  const shouldServeClient = config.nodeEnv === 'production' && fs.existsSync(indexFile);

  if (shouldServeClient) {
    app.use(
      express.static(clientDistDir, {
        index: false,
        setHeaders(res, filePath) {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      }),
    );

    app.get(/^(?!\/api(?:\/|$)).*/, (req, res, next) => {
      const lastSegment = req.path.split('/').pop() ?? '';
      if (lastSegment.includes('.')) {
        next();
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(indexFile);
    });
  }

  app.use(notFound);
  app.use(createErrorHandler({ logger }));

  return app;
}
