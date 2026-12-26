import { Prisma } from '@prisma/client';

export class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function notFoundHandler(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

// Express recognizes 4-parameter functions as central error-handling middleware.
export function errorHandler(err, req, res, next) {
  // Handle malformed JSON bodies rejected by express.json().
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Invalid JSON request body.',
        statusCode: 400,
      },
    });
  }

  // Handle oversized JSON payloads rejected by express.json({ limit }).
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      error: {
        message: 'Request payload is too large (max 100kb).',
        statusCode: 413,
      },
    });
  }

  // Translate Prisma database errors into clean HTTP responses.
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return res.status(400).json({
        success: false,
        error: {
          message: 'A file with that name already exists in this workspace.',
          statusCode: 400,
        },
      });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Requested record was not found.',
          statusCode: 404,
        },
      });
    }
  }

  if (err instanceof Prisma.PrismaClientInitializationError) {
    console.error(err);
    return res.status(503).json({
      success: false,
      error: {
        message: 'Database connection unavailable.',
        statusCode: 503,
      },
    });
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode === 500 ? 'Internal server error.' : err.message;

  if (statusCode === 500) {
    console.error(err);
  }

  return res.status(statusCode).json({
    success: false,
    error: {
      message,
      statusCode,
    },
  });
}
