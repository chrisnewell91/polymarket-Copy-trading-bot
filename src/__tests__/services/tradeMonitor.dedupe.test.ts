jest.mock('../../config/env', () => ({
    ENV: {
        USER_ADDRESSES: ['0x1234567890abcdef1234567890abcdef12345678'],
        TOO_OLD_TIMESTAMP: 0,
        FETCH_INTERVAL: 5,
        PROXY_WALLET: '0xproxy',
    },
}));

jest.mock('../../models/userHistory', () => ({
    getUserActivityModel: jest.fn(() => ({})),
    getUserPositionModel: jest.fn(() => ({})),
}));

jest.mock('../../utils/errorHandler', () => ({
    ErrorHandler: {
        withErrorHandling: jest.fn(async (fn: () => Promise<unknown> | unknown) => fn()),
        handle: jest.fn(),
    },
}));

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

const { createTradeDedupeKey, persistTradeActivity } = require('../../services/tradeMonitor') as {
    createTradeDedupeKey: (activity: ActivityInput) => string;
    persistTradeActivity: (
        UserActivity: any,
        activity: ActivityInput,
        address: string
    ) => Promise<{ status: string; dedupeKey: string }>;
};

type ActivityInput = {
    transactionHash: string;
    asset: string;
    side: string;
    size: number;
    price: number;
    timestamp: number;
    conditionId: string;
};

const baseActivity: ActivityInput = {
    transactionHash: '0xabc',
    asset: 'asset-1',
    side: 'BUY',
    size: 10,
    price: 0.42,
    timestamp: 1735689600000,
    conditionId: 'condition-1',
};

type StoredDoc = ActivityInput & { dedupeKey: string };

function createUserActivityModel() {
    const storage = new Map<string, StoredDoc>();

    function UserActivity(this: { doc: StoredDoc }, doc: StoredDoc) {
        this.doc = doc;
    }

    (UserActivity as any).findOne = ({ dedupeKey }: { dedupeKey: string }) => ({
        exec: async () => storage.get(dedupeKey) ?? null,
    });

    (UserActivity as any).prototype.save = async function save(this: { doc: StoredDoc }) {
        const key = this.doc.dedupeKey;

        if (storage.has(key)) {
            const duplicateError = new Error('duplicate key') as Error & { code: number };
            duplicateError.code = 11000;
            throw duplicateError;
        }

        storage.set(key, this.doc);
        return this.doc;
    };

    return {
        UserActivity: UserActivity as any,
        storage,
    };
}

describe('tradeMonitor dedupe', () => {
    it('saves both events when tx hash is the same but fills are distinct', async () => {
        const { UserActivity, storage } = createUserActivityModel();

        const first = { ...baseActivity, size: 10, price: 0.42, timestamp: 1735689600000 };
        const second = { ...baseActivity, size: 5, price: 0.45, timestamp: 1735689601000 };

        const firstResult = await persistTradeActivity(
            UserActivity,
            first,
            '0x1234567890abcdef1234567890abcdef12345678'
        );
        const secondResult = await persistTradeActivity(
            UserActivity,
            second,
            '0x1234567890abcdef1234567890abcdef12345678'
        );

        expect(firstResult.status).toBe('inserted');
        expect(secondResult.status).toBe('inserted');
        expect(createTradeDedupeKey(first)).not.toBe(createTradeDedupeKey(second));
        expect(storage.size).toBe(2);
    });

    it('skips exact duplicate event safely on second insert', async () => {
        const { UserActivity, storage } = createUserActivityModel();
        const activity = { ...baseActivity };

        const firstResult = await persistTradeActivity(
            UserActivity,
            activity,
            '0x1234567890abcdef1234567890abcdef12345678'
        );
        const secondResult = await persistTradeActivity(
            UserActivity,
            activity,
            '0x1234567890abcdef1234567890abcdef12345678'
        );

        expect(firstResult.status).toBe('inserted');
        expect(secondResult.status).toBe('already_seen');
        expect(storage.size).toBe(1);
    });
});
