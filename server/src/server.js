import fs from 'node:fs/promises';
import { loadDotenv, loadEnv, EnvValidationError } from './config/env.js';
import {
  connectDatabase,
  disconnectDatabase,
  registerDatabaseListeners,
} from './config/database.js';
import { createApp } from './app.js';

const SHUTDOWN_TIMEOUT_MS = 10_000;

async function shutdown(server, signal) {
  console.log(`\n${signal} received. Shutting down gracefully...`);

  const forceExitTimer = setTimeout(() => {
    console.error('Graceful shutdown timed out; forcing exit.');
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExitTimer.unref();

  await new Promise((resolve) => {
    server.close((error) => {
      if (error) {
        console.error(`Error while closing the HTTP server: ${error.message}`);
        process.exitCode = 1;
      }
      resolve();
    });
  });

  try {
    await disconnectDatabase();
  } catch (error) {
    console.error(`Error while disconnecting MongoDB: ${error.message}`);
    process.exitCode = 1;
  }

  clearTimeout(forceExitTimer);
  process.exit(process.exitCode ?? 0);
}

async function start() {
  loadDotenv();

  let config;
  try {
    config = loadEnv(process.env);
  } catch (error) {
    if (error instanceof EnvValidationError) {
      console.error(error.message);
    } else {
      console.error('Invalid environment configuration.');
    }
    process.exitCode = 1;
    return;
  }

  try {
    await fs.mkdir(config.uploadDir, { recursive: true, mode: 0o700 });
  } catch (error) {
    console.error('Could not prepare the private upload directory. Check UPLOAD_DIR.');
    if (config.nodeEnv !== 'production') {
      console.error(error.message);
    }
    process.exitCode = 1;
    return;
  }

  registerDatabaseListeners(console);

  try {
    await connectDatabase(config.mongodbUri);
  } catch (error) {
    console.error('Could not connect to MongoDB. Check MONGODB_URI and that MongoDB is running.');
    if (config.nodeEnv !== 'production') {
      console.error(error.message);
    }
    await disconnectDatabase().catch(() => {});
    process.exitCode = 1;
    return;
  }

  const app = createApp({ config });
  const server = app.listen(config.port, () => {
    console.log(`JobConnect API listening on http://localhost:${config.port} (${config.nodeEnv})`);
    console.log(`Health check: http://localhost:${config.port}/api/v1/health`);
  });

  server.on('error', async (error) => {
    console.error(`HTTP server error: ${error.message}`);
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  });

  let closing = false;
  const handleSignal = (signal) => {
    if (closing) return;
    closing = true;
    shutdown(server, signal).catch((error) => {
      console.error(`Shutdown failed: ${error.message}`);
      process.exit(1);
    });
  };

  process.once('SIGINT', () => handleSignal('SIGINT'));
  process.once('SIGTERM', () => handleSignal('SIGTERM'));
}

start().catch((error) => {
  console.error(`Unexpected startup error: ${error.message}`);
  process.exit(1);
});
