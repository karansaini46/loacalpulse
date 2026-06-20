import { Request, Response, NextFunction } from 'express';
import { ApiResponse, ApiError } from '@localpulse/shared';
import { ZodError } from 'zod';
import { AppError } from '../lib/errors';

export function errorHandler(
  error: unknown,
  req: Request,
  res: Response<ApiResponse<null>>,
  next: NextFunction
): void {
  console.error('Unhandled error:', error);

  let apiError: ApiError = {
    code: 'INTERNAL_SERVER_ERROR',
    message: 'An unexpected error occurred',
  };

  let statusCode = 500;

  if (error instanceof AppError) {
    statusCode = error.statusCode;
    apiError = {
      code: error.code,
      message: error.message,
    };
  } else if (error instanceof ZodError) {
    statusCode = 400;
    apiError = {
      code: 'VALIDATION_ERROR',
      message: 'Invalid request data',
      details: error.errors,
    };
  } else if (error instanceof Error) {
    // In production, we might want to hide the exact error message unless it's a known operational error
    if (process.env.NODE_ENV === 'development') {
      apiError.message = error.message;
    }
  }

  res.status(statusCode).json({
    success: false,
    error: apiError,
    timestamp: new Date().toISOString(),
  });
}
