import pino from 'pino';

/** A logger that writes nothing, for tests that build Express apps. */
export const silentLogger = pino({ level: 'silent' });
