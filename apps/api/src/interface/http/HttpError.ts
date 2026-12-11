/** Errors that belong to the HTTP edge itself (authentication, routing), not to the domain. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = 'HttpError';
  }

  static unauthenticated(message = 'Authentication required'): HttpError {
    return new HttpError(401, 'UNAUTHENTICATED', message);
  }

  static forbidden(message = 'You do not have permission to do this'): HttpError {
    return new HttpError(403, 'FORBIDDEN', message);
  }

  static routeNotFound(method: string, path: string): HttpError {
    return new HttpError(404, 'ROUTE_NOT_FOUND', `No route for ${method} ${path}`);
  }
}
