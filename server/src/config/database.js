import mongoose from 'mongoose';

const CONNECTED = 1;
let listenersRegistered = false;

/**
 * Report only what the public health endpoint is allowed to reveal.
 */
export function getDatabaseStatus() {
  return mongoose.connection.readyState === CONNECTED ? 'connected' : 'disconnected';
}

export async function connectDatabase(uri, options = {}) {
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
    ...options,
  });
  return mongoose.connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function registerDatabaseListeners(logger = console) {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('error', (error) => {
    logger.error(`MongoDB connection error: ${error.message}`);
  });
  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB disconnected. Health checks will report unavailable until reconnected.');
  });
  mongoose.connection.on('reconnected', () => {
    logger.info('MongoDB reconnected.');
  });
}
