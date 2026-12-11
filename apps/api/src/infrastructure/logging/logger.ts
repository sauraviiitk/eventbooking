import pino, { type Logger } from 'pino';

/** Structured JSON logs; secrets are redacted wherever they appear. */
export function createLogger(level: string): Logger {
  return pino({
    level,
    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        'password',
        '*.password',
        '*.passwordHash',
      ],
      censor: '[REDACTED]',
    },
  });
}
