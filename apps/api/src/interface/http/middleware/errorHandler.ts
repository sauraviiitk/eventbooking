import type { ApiErrorBody } from '@event-booking/contracts';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { Logger } from 'pino';
import { ZodError } from 'zod';
import { DomainError } from '@/domain/shared/DomainError';
import { statusForDomainCode } from '../errorStatus';
import { HttpError } from '../HttpError';

interface Mapped {
  status: number;
  body: ApiErrorBody;
}

function body(code: string, message: string, details: Record<string, unknown> = {}): ApiErrorBody {
  return { error: { code, message, details } };
}

function isMalformedJson(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { type?: unknown }).type === 'entity.parse.failed'
  );
}

export function mapError(error: unknown): Mapped {
  if (error instanceof DomainError) {
    return {
      status: statusForDomainCode(error.code),
      body: body(error.code, error.message, { ...error.details }),
    };
  }
  if (error instanceof HttpError) {
    return { status: error.status, body: body(error.code, error.message, error.details) };
  }
  if (error instanceof ZodError) {
    const issues = error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
    return {
      status: 400,
      body: body('VALIDATION_FAILED', 'Request validation failed', { issues }),
    };
  }
  if (isMalformedJson(error)) {
    return { status: 400, body: body('MALFORMED_JSON', 'Request body is not valid JSON') };
  }
  return { status: 500, body: body('INTERNAL_ERROR', 'Something went wrong') };
}

export function errorHandler(logger: Logger): ErrorRequestHandler {
  return (error, _req, res, _next) => {
    const { status, body: payload } = mapError(error);
    if (status >= 500) {
      logger.error({ err: error }, 'Unhandled error');
    }
    res.status(status).json(payload);
  };
}

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(HttpError.routeNotFound(req.method, req.path));
};
