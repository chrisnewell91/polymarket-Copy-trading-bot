/**
 * Winston keeps a record only when its numeric level is less than or equal to
 * the configured level, so a lower number is more severe.
 *
 * The LogLevel enum in logger.ts uses the opposite order for the console
 * helpers. Do not reuse those enum values as Winston levels: at LOG_LEVEL=INFO
 * that mapping drops warn, error, and critical from the log file and keeps debug.
 */
export const WINSTON_LEVELS = {
    critical: 0,
    error: 1,
    warn: 2,
    info: 3,
    debug: 4,
} as const;
