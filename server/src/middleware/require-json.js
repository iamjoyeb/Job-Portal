import { AppError } from '../lib/app-error.js';

/**
 * Guard for endpoints that accept a JSON request body.
 */
export function requireJson(req, _res, next) {
  if (!req.is('application/json')) {
    next(new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json.'));
    return;
  }
  next();
}
