import mongoose from 'mongoose';
import { ClobClient } from '@polymarket/clob-client';
import { UserActivityInterface } from '../../interfaces/User';
import postOrder from '../../utils/postOrder';
import { getUserActivityModel } from '../../models/userHistory';
import { ErrorHandler } from '../../utils/errorHandler';

jest.mock('@polymarket/clob-client');
jest.mock('../../config/env', () => ({
    ENV: {
        TRADE_AGGREGATION_WINDOW_SECONDS: 60,
        RETRY_LIMIT: 3,
        TRADE_MULTIPLIER: 1,
        COPY_PERCENTAGE: 10,
    },
}));
jest.mock('../../services/OrderValidator', () => ({
    validateTrade: jest.fn(),
}));
jest.mock('../../utils/postOrder', () => ({
    __esModule: true,
    default: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../../utils/logger', () => ({
    __esModule: true,
    default: {
        info: jest.fn(),
        error: jest.fn(),
        warning: jest.fn(),
        trade: jest.fn(),
        balance: jest.fn(),
        separator: jest.fn(),
        header: jest.fn(),
    },
}));
jest.mock('../../models/userHistory', () => ({
    getUserActivityModel: jest.fn(),
}));
jest.mock('../../utils/errorHandler', () => ({
    ErrorHandler: {
        withErrorHandling: jest.fn((fn: () => Promise<unknown>) => fn()),
        handle: jest.fn(),
    },
}));

import { executeTrade, executeAggregatedTrades } from '../../services/ExecutionEngine';
import { validateTrade } from '../../services/OrderValidator';
import {
    addToAggregationBuffer,
    getReadyAggregatedTrades,
    clearAggregationBuffer,
    TradeWithUser,
} from '../../services/TradeAggregator';
import { calculateOrderSize, CopyStrategy } from '../../config/copyStrategy';

const createActivity = (overrides: Partial<UserActivityInterface> = {}): UserActivityInterface => ({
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
    ...overrides,
});

describe('Trade Flow Integration Tests', () => {
    let mockClobClient: jest.Mocked<ClobClient>;
    let updateOne: jest.Mock;

    beforeEach(() => {
        jest.clearAllMocks();
        clearAggregationBuffer();
        mockClobClient = {} as jest.Mocked<ClobClient>;
        updateOne = jest.fn(() => ({ exec: jest.fn().mockResolvedValue({}) }));
        (getUserActivityModel as jest.Mock).mockReturnValue({ updateOne });
        (ErrorHandler.withErrorHandling as jest.Mock).mockImplementation(
            (fn: () => Promise<unknown>) => fn()
        );
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    describe('Single Trade Execution Flow', () => {
        it('should execute a valid trade successfully', async () => {
            const mockTrade = createActivity();

            const mockValidation = {
                isValid: true,
                myPosition: undefined,
                userPosition: undefined,
                myBalance: 1000,
                userBalance: 5000,
            };

            (validateTrade as jest.Mock).mockResolvedValue(mockValidation);

            await executeTrade(mockClobClient, mockTrade, '0xuser');

            expect(validateTrade).toHaveBeenCalledWith(mockTrade, '0xuser');
            expect(postOrder).toHaveBeenCalled();
            // Completion (`bot: true`) is written inside postOrder, which this test stubs.
            // executeTrade itself only marks the trade as in progress.
            expect(updateOne).toHaveBeenCalledTimes(1);
            expect(updateOne).toHaveBeenCalledWith(
                { _id: mockTrade._id },
                { $set: { botExcutedTime: 1 } }
            );
        });

        it('should handle validation failure', async () => {
            const mockTrade = createActivity();

            const mockValidation = {
                isValid: false,
                reason: 'Insufficient balance',
            };

            (validateTrade as jest.Mock).mockResolvedValue(mockValidation);

            await executeTrade(mockClobClient, mockTrade, '0xuser');

            expect(validateTrade).toHaveBeenCalledWith(mockTrade, '0xuser');
            expect(postOrder).not.toHaveBeenCalled();
            expect(updateOne).toHaveBeenCalledWith(
                { _id: mockTrade._id },
                { $set: { botExcutedTime: -1 } }
            );
        });

        it('should mark the trade failed when postOrder throws', async () => {
            const mockTrade = createActivity();
            (validateTrade as jest.Mock).mockResolvedValue({
                isValid: true,
                myBalance: 1000,
                userBalance: 5000,
            });
            (postOrder as jest.Mock).mockRejectedValueOnce(new Error('order book unavailable'));

            await executeTrade(mockClobClient, mockTrade, '0xuser');

            expect(updateOne).toHaveBeenCalledWith(
                { _id: mockTrade._id },
                { $set: { botExcutedTime: -1 } }
            );
        });
    });

    describe('Trade Aggregation Flow', () => {
        it('should aggregate and execute multiple trades', async () => {
            jest.useFakeTimers();
            jest.setSystemTime(new Date('2024-01-01T00:00:00.000Z'));

            const trades: TradeWithUser[] = [
                {
                    ...createActivity({ usdcSize: 50, price: 1.0 }),
                    userAddress: '0xuser',
                },
                {
                    ...createActivity({ usdcSize: 75, price: 1.1 }),
                    userAddress: '0xuser',
                },
            ];

            trades.forEach((trade) => addToAggregationBuffer(trade));

            jest.advanceTimersByTime(70 * 1000);

            (validateTrade as jest.Mock).mockResolvedValue({
                isValid: true,
                myBalance: 1000,
                userBalance: 5000,
            });

            const aggregatedTrades = await getReadyAggregatedTrades();
            await executeAggregatedTrades(mockClobClient, aggregatedTrades);

            expect(aggregatedTrades).toHaveLength(1);
            expect(aggregatedTrades[0].totalUsdcSize).toBe(125);
            expect(postOrder).toHaveBeenCalledTimes(1);
            for (const trade of trades) {
                expect(updateOne).toHaveBeenCalledWith({ _id: trade._id }, { $set: { bot: true } });
            }
        });

        it('copies a rejected order marker onto every leg without treating it as a clean fill', async () => {
            jest.useFakeTimers();
            jest.setSystemTime(new Date('2024-01-01T00:00:00.000Z'));

            const trades: TradeWithUser[] = [
                { ...createActivity({ usdcSize: 40, price: 0.4 }), userAddress: '0xuser' },
                { ...createActivity({ usdcSize: 70, price: 0.5 }), userAddress: '0xuser' },
            ];
            trades.forEach((trade) => addToAggregationBuffer(trade));
            jest.advanceTimersByTime(70 * 1000);

            (validateTrade as jest.Mock).mockResolvedValue({
                isValid: true,
                myBalance: 1000,
                userBalance: 5000,
            });
            (postOrder as jest.Mock).mockResolvedValueOnce({ bot: true, botExcutedTime: 3 });

            const aggregatedTrades = await getReadyAggregatedTrades();
            await executeAggregatedTrades(mockClobClient, aggregatedTrades);

            for (const trade of trades) {
                expect(updateOne).toHaveBeenCalledWith(
                    { _id: trade._id },
                    { $set: { bot: true, botExcutedTime: 3 } }
                );
            }
            expect(updateOne).not.toHaveBeenCalledWith(
                { _id: trades[1]._id },
                { $set: { botExcutedTime: -1 } }
            );
        });

        it('does not mark a handled order failed when the completion write fails', async () => {
            jest.useFakeTimers();
            jest.setSystemTime(new Date('2024-01-01T00:00:00.000Z'));

            const trades: TradeWithUser[] = [
                { ...createActivity({ usdcSize: 40, price: 0.4 }), userAddress: '0xuser' },
                { ...createActivity({ usdcSize: 70, price: 0.5 }), userAddress: '0xuser' },
            ];
            trades.forEach((trade) => addToAggregationBuffer(trade));
            jest.advanceTimersByTime(70 * 1000);

            (validateTrade as jest.Mock).mockResolvedValue({
                isValid: true,
                myBalance: 1000,
                userBalance: 5000,
            });
            (postOrder as jest.Mock).mockResolvedValueOnce({ bot: true });

            const attempts = new Map<string, number>();
            updateOne.mockImplementation(
                (filter: { _id: unknown }, update: { $set?: { bot?: boolean } }) => {
                    const id = String(filter._id);
                    if (update.$set?.bot === true && id === String(trades[0]._id)) {
                        const count = (attempts.get(id) ?? 0) + 1;
                        attempts.set(id, count);
                        if (count <= 2) {
                            return {
                                exec: jest.fn().mockRejectedValue(new Error('db write failed')),
                            };
                        }
                    }
                    return { exec: jest.fn().mockResolvedValue({}) };
                }
            );

            const aggregatedTrades = await getReadyAggregatedTrades();
            await executeAggregatedTrades(mockClobClient, aggregatedTrades);

            expect(updateOne).not.toHaveBeenCalledWith(
                { _id: trades[0]._id },
                { $set: { botExcutedTime: -1 } }
            );
            expect(updateOne).toHaveBeenCalledWith({ _id: trades[1]._id }, { $set: { bot: true } });
        });

        it('should mark every aggregated leg failed when postOrder throws', async () => {
            jest.useFakeTimers();
            jest.setSystemTime(new Date('2024-01-01T00:00:00.000Z'));

            const trades: TradeWithUser[] = [
                { ...createActivity({ usdcSize: 50, price: 1.0 }), userAddress: '0xuser' },
                { ...createActivity({ usdcSize: 75, price: 1.1 }), userAddress: '0xuser' },
            ];
            trades.forEach((trade) => addToAggregationBuffer(trade));
            jest.advanceTimersByTime(70 * 1000);

            (validateTrade as jest.Mock).mockResolvedValue({
                isValid: true,
                myBalance: 1000,
                userBalance: 5000,
            });
            (postOrder as jest.Mock).mockRejectedValueOnce(new Error('submit failed'));

            const aggregatedTrades = await getReadyAggregatedTrades();
            await executeAggregatedTrades(mockClobClient, aggregatedTrades);

            for (const trade of trades) {
                expect(updateOne).toHaveBeenCalledWith(
                    { _id: trade._id },
                    { $set: { botExcutedTime: -1 } }
                );
            }
            expect(updateOne).not.toHaveBeenCalledWith(
                { _id: trades[1]._id },
                { $set: { bot: true } }
            );
        });
    });

    describe('Order Size Calculation Integration', () => {
        it('should integrate with copy strategy configuration', () => {
            const config = {
                strategy: CopyStrategy.PERCENTAGE,
                copySize: 10.0,
                maxOrderSizeUSD: 100.0,
                minOrderSizeUSD: 1.0,
            };

            const result = calculateOrderSize(config, 200.0, 500.0, 0);

            expect(result.baseAmount).toBe(20.0);
            expect(result.finalAmount).toBe(20.0);
            expect(result.strategy).toBe('PERCENTAGE');
            expect(result.cappedByMax).toBe(false);
            expect(result.reducedByBalance).toBe(false);
            expect(result.belowMinimum).toBe(false);
        });

        it('should handle balance constraints', () => {
            const config = {
                strategy: CopyStrategy.PERCENTAGE,
                copySize: 50.0,
                maxOrderSizeUSD: 1000.0,
                minOrderSizeUSD: 1.0,
            };

            const result = calculateOrderSize(config, 200.0, 50.0, 0);

            // 50% of $200 is $100, then the 1% balance buffer leaves 50 * 0.99 = $49.50.
            expect(result.finalAmount).toBe(49.5);
            expect(result.reducedByBalance).toBe(true);
        });
    });
});
