import mongoose from 'mongoose';
import { ErrorHandler } from '../../utils/errorHandler';
import { getUserActivityModel } from '../../models/userHistory';

jest.mock('../../utils/logger', () => ({
    __esModule: true,
    default: {
        info: jest.fn(),
        warning: jest.fn(),
        error: jest.fn(),
    },
}));

jest.mock('../../models/userHistory', () => ({
    getUserActivityModel: jest.fn(() => ({
        updateOne: jest.fn(() => ({ exec: jest.fn().mockResolvedValue({}) })),
    })),
}));

jest.mock('../../utils/errorHandler', () => ({
    ErrorHandler: {
        withErrorHandling: jest.fn((fn: () => Promise<unknown>) => fn()),
        handle: jest.fn(),
    },
}));

jest.mock('../../config/env', () => ({
    ENV: {
        TRADE_AGGREGATION_WINDOW_SECONDS: 60,
    },
}));

import {
    addToAggregationBuffer,
    getReadyAggregatedTrades,
    getAggregationBufferSize,
    clearAggregationBuffer,
    TradeWithUser,
} from '../../services/TradeAggregator';

describe('TradeAggregator', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        clearAggregationBuffer();
        jest.useFakeTimers();
        jest.setSystemTime(new Date('2024-01-01T00:00:00.000Z'));
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    const createMockTrade = (overrides: Partial<TradeWithUser> = {}): TradeWithUser => ({
        _id: new mongoose.Types.ObjectId(),
        proxyWallet: '0xproxy',
        timestamp: Date.now(),
        conditionId: 'cond1',
        type: 'trade',
        size: 100,
        usdcSize: 100,
        transactionHash: '0xhash',
        price: 1.0,
        asset: 'asset1',
        side: 'BUY',
        outcomeIndex: 0,
        title: 'Test Market',
        slug: 'test-market',
        icon: 'icon',
        eventSlug: 'event',
        outcome: 'outcome',
        name: 'Test User',
        pseudonym: 'testuser',
        bio: 'bio',
        profileImage: 'image',
        profileImageOptimized: 'optimized',
        bot: false,
        botExcutedTime: 0,
        userAddress: '0x123',
        ...overrides,
    });

    describe('addToAggregationBuffer', () => {
        it('should create new aggregation for first trade', () => {
            const trade = createMockTrade();

            addToAggregationBuffer(trade);

            expect(getAggregationBufferSize()).toBe(1);
        });

        it('should not count the same activity twice when the executor polls again', async () => {
            const trade = createMockTrade({ usdcSize: 2, price: 0.4 });

            expect(addToAggregationBuffer(trade)).toBe(true);
            expect(addToAggregationBuffer({ ...trade, price: 0.9 })).toBe(false);

            jest.advanceTimersByTime(65 * 1000);
            const readyTrades = await getReadyAggregatedTrades();

            expect(readyTrades).toHaveLength(1);
            expect(readyTrades[0].trades).toHaveLength(1);
            expect(readyTrades[0].totalUsdcSize).toBe(2);
            expect(readyTrades[0].averagePrice).toBe(0.4);
        });

        it('should aggregate multiple trades with same key', async () => {
            const trade1 = createMockTrade({
                usdcSize: 100,
                price: 1.0,
            });

            const trade2 = createMockTrade({
                usdcSize: 50,
                price: 1.1,
            });

            addToAggregationBuffer(trade1);
            addToAggregationBuffer(trade2);

            expect(getAggregationBufferSize()).toBe(1);

            jest.advanceTimersByTime(65 * 1000);
            const readyTrades = await getReadyAggregatedTrades();
            expect(readyTrades).toHaveLength(1);
            expect(readyTrades[0].totalUsdcSize).toBe(150);
            expect(readyTrades[0].trades).toHaveLength(2);
        });

        it('should calculate weighted average price correctly', async () => {
            const trade1 = createMockTrade({
                usdcSize: 100,
                price: 1.0,
            });

            const trade2 = createMockTrade({
                usdcSize: 200,
                price: 1.5,
            });

            addToAggregationBuffer(trade1);
            addToAggregationBuffer(trade2);

            jest.advanceTimersByTime(65 * 1000);
            const readyTrades = await getReadyAggregatedTrades();
            // Weighted average: (100 * 1.0 + 200 * 1.5) / 300 = 400 / 300
            expect(readyTrades[0].averagePrice).toBeCloseTo(1.3333, 4);
        });

        it('should handle different aggregation keys separately', () => {
            const trade1 = createMockTrade({
                userAddress: '0x123',
            });

            const trade2 = createMockTrade({
                userAddress: '0x456',
                usdcSize: 50,
                price: 1.1,
            });

            addToAggregationBuffer(trade1);
            addToAggregationBuffer(trade2);

            expect(getAggregationBufferSize()).toBe(2);
        });
    });

    describe('getReadyAggregatedTrades', () => {
        it('should return empty array when no trades are ready', async () => {
            const trade = createMockTrade();

            addToAggregationBuffer(trade);

            jest.advanceTimersByTime(30 * 1000);

            const readyTrades = await getReadyAggregatedTrades();
            expect(readyTrades).toHaveLength(0);
        });

        it('should return trades when window time has passed', async () => {
            const trade = createMockTrade({
                userAddress: '0x123',
                usdcSize: 100,
            });

            addToAggregationBuffer(trade);

            jest.advanceTimersByTime(65 * 1000);

            const readyTrades = await getReadyAggregatedTrades();
            expect(readyTrades).toHaveLength(1);
            expect(readyTrades[0].userAddress).toBe('0x123');
            expect(readyTrades[0].totalUsdcSize).toBe(100);
        });

        it('should skip aggregations below minimum size', async () => {
            const trade = createMockTrade({
                usdcSize: 0.5,
            });

            addToAggregationBuffer(trade);

            jest.advanceTimersByTime(65 * 1000);

            const readyTrades = await getReadyAggregatedTrades();
            expect(readyTrades).toHaveLength(0);
            expect(getAggregationBufferSize()).toBe(0);
        });

        it('should mark individual trades as processed when skipping small aggregations', async () => {
            const tradeId = new mongoose.Types.ObjectId();
            const mockModel = {
                updateOne: jest.fn(() => ({ exec: jest.fn().mockResolvedValue({}) })),
            };
            (getUserActivityModel as jest.Mock).mockReturnValue(mockModel);
            (ErrorHandler.withErrorHandling as jest.Mock).mockImplementation(
                (fn: () => Promise<unknown>) => fn()
            );

            const trade = createMockTrade({
                usdcSize: 0.5,
                _id: tradeId,
            });

            addToAggregationBuffer(trade);

            jest.advanceTimersByTime(65 * 1000);

            const readyTrades = await getReadyAggregatedTrades();

            expect(readyTrades).toHaveLength(0);
            expect(mockModel.updateOne).toHaveBeenCalledWith({ _id: tradeId }, { bot: true });
        });

        it('should handle multiple ready aggregations', async () => {
            const trade1 = createMockTrade({
                userAddress: '0x123',
                conditionId: 'cond1',
                asset: 'asset1',
                side: 'BUY',
                usdcSize: 100,
            });

            const trade2 = createMockTrade({
                userAddress: '0x456',
                conditionId: 'cond2',
                asset: 'asset2',
                side: 'SELL',
                usdcSize: 200,
                price: 1.5,
            });

            addToAggregationBuffer(trade1);
            addToAggregationBuffer(trade2);

            jest.advanceTimersByTime(65 * 1000);

            const readyTrades = await getReadyAggregatedTrades();
            expect(readyTrades).toHaveLength(2);
            expect(getAggregationBufferSize()).toBe(0);
        });
    });

    describe('getAggregationBufferSize', () => {
        it('should return 0 for empty buffer', () => {
            expect(getAggregationBufferSize()).toBe(0);
        });

        it('should return correct size after adding trades', () => {
            const trade1 = createMockTrade({
                userAddress: '0x123',
                conditionId: 'cond1',
                asset: 'asset1',
                side: 'BUY',
            });

            const trade2 = createMockTrade({
                userAddress: '0x456',
                conditionId: 'cond2',
                asset: 'asset2',
                side: 'SELL',
                usdcSize: 200,
                price: 1.5,
            });

            addToAggregationBuffer(trade1);
            expect(getAggregationBufferSize()).toBe(1);

            addToAggregationBuffer(trade2);
            expect(getAggregationBufferSize()).toBe(2);
        });
    });
});
