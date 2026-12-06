import { Writable } from 'stream';
import * as winston from 'winston';
import { WINSTON_LEVELS } from '../../utils/winstonLevels';

describe('Winston log levels', () => {
    const capture = (configuredLevel: string): string => {
        const lines: string[] = [];
        const sink = new Writable({
            write(chunk, _encoding, callback) {
                lines.push(chunk.toString());
                callback();
            },
        });
        const logger = winston.createLogger({
            level: configuredLevel,
            levels: WINSTON_LEVELS,
            transports: [new winston.transports.Stream({ stream: sink })],
        });

        logger.debug('debug-line');
        logger.info('info-line');
        logger.warn('warn-line');
        logger.error('error-line');
        logger.log('critical', 'critical-line');

        return lines.join('');
    };

    it('keeps warn, error, and critical at INFO and drops debug', () => {
        const output = capture('info');

        expect(output).toContain('info-line');
        expect(output).toContain('warn-line');
        expect(output).toContain('error-line');
        expect(output).toContain('critical-line');
        expect(output).not.toContain('debug-line');
    });

    it('drops info when the configured level is warn', () => {
        const output = capture('warn');

        expect(output).not.toContain('info-line');
        expect(output).not.toContain('debug-line');
        expect(output).toContain('warn-line');
        expect(output).toContain('error-line');
        expect(output).toContain('critical-line');
    });
});
