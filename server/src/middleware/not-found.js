import { AppError } from '../lib/app-error.js';

export function notFound(_req, _res, next) {
  next(new AppError(404, 'NOT_FOUND', 'The requested resource was not found.'));
}
