import mongoose from 'mongoose';
import { UserActivityInterface, UserPositionInterface } from '../../interfaces/User';
import fetchData from '../../utils/fetchData';
import getMyBalance from '../../utils/getMyBalance';
import { validateTrade } from '../../services/OrderValidator';

jest.mock('../../config/env', () => ({
    ENV: {
        PROXY_WALLET: '0x0000000000000000000000000000000000000001',
        COPY_STRATEGY_CONFIG: {
            strategy: 'PERCENTAGE',
            copySize: 10,
            maxOrderSizeUSD: 100,
            minOrderSizeUSD: 1,
        },
    },
}));

jest.mock('../../utils/fetchData', () => ({
    __esModule: true,
    default: jest.fn(),
}));

jest.mock('../../utils/getMyBalance', () => ({
    __esModule: true,
    default: jest.fn(),
}));

jest.mock('../../utils/logger', () => ({
    __esModule: true,
    default: {
        info: jest.fn(),
        warning: jest.fn(),
        error: jest.fn(),
    },
}));

jest.mock('../../utils/errorHandler', () => ({
    ErrorHandler: {
        handle: jest.fn(),
    },
}));

jest.mock('../../utils/circuitBreaker', () => ({
    CircuitBreakerRegistry: {
        getBreaker: jest.fn(() => ({
            execute: (operation: () => Promise<unknown>) => operation(),
        })),
    },
}));

const mockedFetch = fetchData as jest.MockedFunction<typeof fetchData>;
const mockedBalance = getMyBalance as jest.MockedFunction<typeof getMyBalance>;

const position = (asset: string, conditionId: string, size: number): UserPositionInterface =>
    ({
        _id: new mongoose.Types.ObjectId(),
        proxyWallet: '0x0000000000000000000000000000000000000001',
        asset,
        conditionId,
        size,
        avgPrice: 0.5,
        initialValue: size * 0.5,
        currentValue: size * 0.5,
        cashPnl: 0,
        percentPnl: 0,
        totalBought: size,
        realizedPnl: 0,
        percentRealizedPnl: 0,
        curPrice: 0.5,
        redeemable: false,
        mergeable: false,
        title: 'Market',
        slug: 'market',
        icon: '',
        eventSlug: 'event',
        outcome: asset,
        outcomeIndex: 0,
        oppositeOutcome: 'NO',
        oppositeAsset: 'other',
        endDate: '',
        negativeRisk: false,
    }) as UserPositionInterface;

const trade = (overrides: Partial<UserActivityInterface> = {}): UserActivityInterface => ({
    _id: new mongoose.Types.ObjectId(),
    proxyWallet: '0xproxy',
    timestamp: Date.now(),
    conditionId: 'cond-1',
    type: 'TRADE',
    size: 100,
    usdcSize: 500,
    transactionHash: '0xhash',
    price: 0.5,
    asset: 'token-yes',
    side: 'BUY',
    outcomeIndex: 0,
    title: 'Market',
    slug: 'market',
    icon: '',
    eventSlug: 'event',
    outcome: 'YES',
    name: 'Trader',
    pseudonym: 'trader',
    bio: '',
    profileImage: '',
    profileImageOptimized: '',
    bot: false,
    botExcutedTime: 0,
    ...overrides,
});

describe('validateTrade', () => {
    const myPositions = [position('token-no', 'cond-1', 40), position('token-yes', 'cond-1', 10)];
    const userPositions = [position('token-no', 'cond-1', 80), position('token-yes', 'cond-1', 25)];

    beforeEach(() => {
        jest.clearAllMocks();
        mockedFetch.mockImplementation(async (url: string) => {
            if (url.includes('0x0000000000000000000000000000000000000001')) {
                return myPositions;
            }
            return userPositions;
        });
        mockedBalance.mockResolvedValue(100);
    });

    it('matches the outcome token instead of the first position on the condition', async () => {
        const result = await validateTrade(trade({ asset: 'token-yes' }), '0xtrader');

        expect(result.isValid).toBe(true);
        expect(result.myPosition?.asset).toBe('token-yes');
        expect(result.myPosition?.size).toBe(10);
        expect(result.userPosition?.asset).toBe('token-yes');
        expect(result.userPosition?.size).toBe(25);
    });

    it('does not reject a buy the wallet can afford just because the leader size is larger', async () => {
        const result = await validateTrade(trade({ side: 'BUY', usdcSize: 500 }), '0xtrader');

        expect(result.isValid).toBe(true);
        expect(result.myBalance).toBe(100);
    });
});
