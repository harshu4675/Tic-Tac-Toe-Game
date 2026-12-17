import { AppError } from '../utils/errors.js';
import { env } from '../config/env.js';

export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, 'NOT_FOUND'));
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      ok: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {})
      }
    });
  }

  if (err && err.name === 'ValidationError') {
    return res.status(400).json({
      ok: false,
      error: {
        code: 'SCHEMA_VALIDATION_ERROR',
        message: err.message
      }
    });
  }

  if (err && err.code === 11000) {
    return res.status(409).json({
      ok: false,
      error: {
        code: 'DUPLICATE_RESOURCE',
        message: 'A record with these unique fields already exists.'
      }
    });
  }

  const statusCode = err?.statusCode || 500;
  return res.status(statusCode).json({
    ok: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: env.isProd ? 'Unexpected server error' : err?.message || 'Unexpected server error'
    }
  });
}
