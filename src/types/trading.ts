// Trading Types and Interfaces

export type MarketType = 'crypto' | 'forex';
export type SignalType = 'BUY' | 'SELL' | 'HOLD';
export type Timeframe = '1H' | '15M';

export interface Candle {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Indicators {
  ema200: number;
  ema50: number;
  rsi: number;
  volumeChange: number; // percentage change
}

export interface TradingSignal {
  symbol: string;
  marketType: MarketType;
  timestamp: number;
  trendTimeframe: Timeframe;
  entryTimeframe: Timeframe;
  trendDirection: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  signal: SignalType;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  riskRewardRatio: number;
  confidenceScore: number; // 0-100
  indicators: {
    higher: Indicators;
    lower: Indicators;
  };
  reasoning: string[];
}

export interface MarketPair {
  symbol: string;
  name: string;
  marketType: MarketType;
  lastPrice: number;
  change24h: number;
}

export interface RiskManagement {
  accountBalance: number;
  riskPercentage: number; // 1-2%
  positionSize: number;
  dollarRisk: number;
}
