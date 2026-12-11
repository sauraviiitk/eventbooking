import type { Request, RequestHandler } from 'express';
import type { ZodTypeAny } from 'zod';

type Part = 'params' | 'query' | 'body';
type Schemas = Partial<Record<Part, ZodTypeAny>>;

const PARTS: readonly Part[] = ['params', 'query', 'body'];

/**
 * Parses each configured request part. Failures go to the error handler as a ZodError (400);
 * parsed values, with unknown fields stripped, are exposed on req.validated.
 */
export function validate(schemas: Schemas): RequestHandler {
  return (req, _res, next) => {
    const validated: NonNullable<Request['validated']> = {};
    for (const part of PARTS) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part]);
      if (!result.success) {
        next(result.error);
        return;
      }
      validated[part] = result.data;
    }
    req.validated = validated;
    next();
  };
}

/** Typed read of a part that the validate middleware has already parsed. */
export function validated<T>(req: Request, part: Part): T {
  return req.validated?.[part] as T;
}
