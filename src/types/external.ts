/**
 * Shapes for third-party JSON (Polymarket data API, order books, saved scan files).
 * Fields the bot reads are named so call sites do not need `any`.
 */

export interface RawActivity {
    id?: string;
    timestamp: number;
    slug?: string;
    market?: string;
    asset?: string;
    side?: string;
    price: number;
    usdcSize: number;
    size: number;
    outcome?: string;
    title?: string;
    conditionId?: string;
    transactionHash?: string;
    owner?: string;
    proxyWallet?: string;
}

export interface RawPosition {
    asset?: string;
    conditionId?: string;
    size?: number;
    avgPrice?: number;
    curPrice?: number;
    currentValue?: number;
    initialValue?: number;
    percentPnl?: number;
    cashPnl?: number;
    realizedPnl?: number;
    percentRealizedPnl?: number;
    title?: string;
    slug?: string;
    outcome?: string;
    redeemable?: boolean;
    proxyWallet?: string;
    closed?: boolean;
}

export interface BookLevel {
    price: string;
    size: string;
    owner?: string;
}

export interface TradeLeg {
    side?: string;
    size: number;
    usdcSize: number;
    price?: number;
    timestamp?: number;
}

export interface ChainTransaction {
    to?: string;
    hash?: string;
}
