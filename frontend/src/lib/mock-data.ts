import type { DashboardStats, Position, Trade, ActivityEvent, PerformanceData, BotConfig } from './types';

export const mockStats: DashboardStats = {
  totalPnL: 1247.32,
  totalPnLPercentage: 8.45,
  activePositions: 12,
  totalVolume: 14738.50,
  successRate: 67.3,
  balance: 15987.32,
};

export const mockPositions: Position[] = [
  {
    id: '1',
    market: 'Trump Wins 2024 Election',
    side: 'YES',
    size: 125.50,
    entryPrice: 0.68,
    currentPrice: 0.72,
    pnl: 7.32,
    pnlPercentage: 5.83,
    timestamp: '2024-02-15T10:30:00Z',
  },
  {
    id: '2',
    market: 'Bitcoin Above $50k by March',
    side: 'NO',
    size: 200.00,
    entryPrice: 0.45,
    currentPrice: 0.52,
    pnl: -14.00,
    pnlPercentage: -7.00,
    timestamp: '2024-02-14T14:20:00Z',
  },
  {
    id: '3',
    market: 'Fed Cuts Rates in Q1',
    side: 'YES',
    size: 150.75,
    entryPrice: 0.55,
    currentPrice: 0.61,
    pnl: 16.42,
    pnlPercentage: 10.89,
    timestamp: '2024-02-13T09:15:00Z',
  },
];

export const mockTrades: Trade[] = [
  {
    id: '1',
    trader: '0x7c3db723...e5c6b',
    market: 'Trump Wins 2024 Election',
    side: 'YES',
    amount: 125.50,
    price: 0.68,
    timestamp: '2024-02-15T10:30:00Z',
    status: 'success',
  },
  {
    id: '2',
    trader: '0x8f2ac912...d4a7f',
    market: 'Bitcoin Above $50k by March',
    side: 'NO',
    amount: 200.00,
    price: 0.45,
    timestamp: '2024-02-14T14:20:00Z',
    status: 'success',
  },
];

export const mockActivity: ActivityEvent[] = [
  {
    id: '1',
    type: 'trade_executed',
    message: 'Executed YES trade on "Trump Wins 2024 Election" for $125.50',
    timestamp: '2024-02-15T10:30:15Z',
  },
  {
    id: '2',
    type: 'order_placed',
    message: 'Placed NO order on "Bitcoin Above $50k by March" for $200.00',
    timestamp: '2024-02-14T14:20:45Z',
  },
  {
    id: '3',
    type: 'system',
    message: 'Bot started successfully',
    timestamp: '2024-02-14T09:00:00Z',
  },
];

export const mockPerformance: Record<string, PerformanceData[]> = {
  '24h': Array.from({ length: 24 }, (_, i) => ({
    timestamp: new Date(Date.now() - (23 - i) * 3600000).toISOString(),
    pnl: Math.random() * 100 - 20,
    volume: Math.random() * 500,
  })),
  '7d': Array.from({ length: 7 }, (_, i) => ({
    timestamp: new Date(Date.now() - (6 - i) * 86400000).toISOString(),
    pnl: Math.random() * 500 - 50,
    volume: Math.random() * 2000,
  })),
  '30d': Array.from({ length: 30 }, (_, i) => ({
    timestamp: new Date(Date.now() - (29 - i) * 86400000).toISOString(),
    pnl: Math.random() * 1000 - 100,
    volume: Math.random() * 5000,
  })),
  all: Array.from({ length: 60 }, (_, i) => ({
    timestamp: new Date(Date.now() - (59 - i) * 86400000).toISOString(),
    pnl: Math.random() * 2000 - 200,
    volume: Math.random() * 10000,
  })),
};

export const mockBotConfig: BotConfig = {
  status: 'running',
  strategy: 'PERCENTAGE',
  copySize: 10.0,
  maxOrderSize: 100.0,
  minOrderSize: 1.0,
  traders: [
    '0x7c3db723f1d4d8cb9c550095203b686cb11e5c6b',
    '0x8f2ac912a4e8f7d9c3b1a5e2d4a7f9c8e6b5d3a1',
  ],
};
