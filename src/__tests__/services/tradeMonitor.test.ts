jest.mock('../../config/env', () => ({
    ENV: {
        USER_ADDRESSES: ['0x1234567890123456789012345678901234567890'],
        TOO_OLD_TIMESTAMP: 24,
        FETCH_INTERVAL: 1,
        PROXY_WALLET: '0x1234567890123456789012345678901234567890',
    },
}));

jest.mock('../../models/userHistory', () => ({
    getUserActivityModel: jest.fn(() => ({
        countDocuments: jest.fn(),
        findOne: jest.fn(() => ({ exec: jest.fn() })),
        updateMany: jest.fn(),
    })),
    getUserPositionModel: jest.fn(() => ({
        find: jest.fn(() => ({ exec: jest.fn() })),
        findOneAndUpdate: jest.fn(() => ({ exec: jest.fn() })),
    })),
}));

jest.mock('../../utils/fetchData', () => jest.fn());
jest.mock('../../utils/logger', () => ({
    __esModule: true,
    default: {
        info: jest.fn(),
        success: jest.fn(),
        separator: jest.fn(),
        clearLine: jest.fn(),
        dbConnection: jest.fn(),
        myPositions: jest.fn(),
        tradersPositions: jest.fn(),
    },
}));

jest.mock('../../utils/errorHandler', () => ({
    ErrorHandler: {
        withErrorHandling: jest.fn((fn) => fn()),
        handle: jest.fn(),
    },
}));

jest.mock('../../utils/circuitBreaker', () => ({
    CircuitBreakerRegistry: {
        getBreaker: jest.fn(() => ({ execute: jest.fn((fn) => fn()) })),
    },
}));

import {
    getTradeActivityCutoffTimestampSec,
    isTradeActivityTooOld,
} from '../../services/tradeMonitor';

describe('tradeMonitor cutoff filtering', () => {
    const fixedNowMs = Date.UTC(2025, 0, 1, 12, 0, 0);

    it('accepts a trade newer than cutoff', () => {
        const cutoffTimestampSec = getTradeActivityCutoffTimestampSec(fixedNowMs);
        const newerTradeTimestampSec = cutoffTimestampSec + 1;

        expect(isTradeActivityTooOld(newerTradeTimestampSec, fixedNowMs)).toBe(false);
    });

    it('skips a trade older than cutoff', () => {
        const cutoffTimestampSec = getTradeActivityCutoffTimestampSec(fixedNowMs);
        const olderTradeTimestampSec = cutoffTimestampSec - 1;

        expect(isTradeActivityTooOld(olderTradeTimestampSec, fixedNowMs)).toBe(true);
    });
});
