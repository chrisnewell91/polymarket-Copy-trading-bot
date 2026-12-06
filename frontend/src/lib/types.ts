export type BotStatus = "running" | "stopped" | "paused" | "error";

export type CopyStrategy = "PERCENTAGE" | "FIXED" | "ADAPTIVE";

export type ActivityType = "trade_executed" | "order_placed" | "position_closed" | "error" | "system";

export type PositionSide = "YES" | "NO";

export type TimeRange = "24h" | "7d" | "30d" | "all";

export interface DashboardStats {
  totalPnL: number;
  totalPnLPercentage: number;
  activePositions: number;
  totalVolume: number;
  successRate: number;
  balance: number;
}

export interface Position {
  id: string;
  market: string;
  side: PositionSide;
  size: number;
  entryPrice: number;
  currentPrice: number;
  pnl: number;
  pnlPercentage: number;
  timestamp: string;
}

export interface Trade {
  id: string;
  trader: string;
  market: string;
  side: PositionSide;
  amount: number;
  price: number;
  timestamp: string;
  status: "success" | "failed" | "pending";
}

export interface ActivityEvent {
  id: string;
  type: ActivityType;
  message: string;
  timestamp: string;
  details?: Record<string, unknown>;
}

export interface PerformanceData {
  timestamp: string;
  pnl: number;
  volume: number;
}

export interface BotConfig {
  status: BotStatus;
  strategy: CopyStrategy;
  copySize: number;
  maxOrderSize: number;
  minOrderSize: number;
  traders: string[];
}
