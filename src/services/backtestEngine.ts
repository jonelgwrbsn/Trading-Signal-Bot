// Backtesting Engine
// Tests trading strategies on historical data

import { Candle, TradingSignal } from '../types/trading';

export interface BacktestConfig {
  initialBalance: number;
  riskPerTrade: number; // percentage (1-2)
  timeframe: string;
  startDate?: Date;
  endDate?: Date;
}

export interface BacktestTrade {
  entryDate: Date;
  exitDate: Date;
  symbol: string;
  signal: 'BUY' | 'SELL';
  entryPrice: number;
  exitPrice: number;
  stopLoss: number;
  takeProfit: number;
  quantity: number;
  profitLoss: number;
  profitLossPercent: number;
  duration: number; // in hours
  outcome: 'win' | 'loss' | 'breakeven';
  confidenceScore: number;
  riskRewardRatio: number;
}

export interface BacktestResult {
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  totalProfitLoss: number;
  totalProfitLossPercent: number;
  averageWin: number;
  averageLoss: number;
  profitFactor: number;
  maxDrawdown: number;
  maxDrawdownPercent: number;
  sharpeRatio: number;
  averageTradeDuration: number;
  finalBalance: number;
  equity: { date: Date; balance: number }[];
  trades: BacktestTrade[];
  monthlyReturns: { month: string; return: number }[];
}

export class BacktestEngine {
  /**
   * Run backtest on historical data
   */
  static async runBacktest(
    candles: Candle[],
    signals: TradingSignal[],
    config: BacktestConfig
  ): Promise<BacktestResult> {
    const trades: BacktestTrade[] = [];
    let balance = config.initialBalance;
    const equity: { date: Date; balance: number }[] = [];
    let peak = config.initialBalance;
    let maxDrawdown = 0;

    // Sort signals by date
    const sortedSignals = signals.sort((a, b) => a.timestamp - b.timestamp);

    for (const signal of sortedSignals) {
      if (signal.signal === 'HOLD') continue;

      // Find corresponding candle for signal time
      const entryCandle = candles.find(c => 
        Math.abs(c.timestamp - signal.timestamp) < 60 * 60 * 1000 // Within 1 hour
      );

      if (!entryCandle) continue;

      // Calculate position size
      const riskAmount = balance * (config.riskPerTrade / 100);
      const stopLossDistance = Math.abs(signal.entryPrice - signal.stopLoss);
      const quantity = riskAmount / stopLossDistance;

      // Simulate trade execution
      const trade = await this.simulateTrade(signal, entryCandle, candles, quantity);
      
      if (trade) {
        trades.push(trade);
        balance += trade.profitLoss;

        // Track equity curve
        equity.push({
          date: trade.exitDate,
          balance
        });

        // Calculate drawdown
        if (balance > peak) {
          peak = balance;
        }
        const drawdown = peak - balance;
        if (drawdown > maxDrawdown) {
          maxDrawdown = drawdown;
        }
      }
    }

    // Calculate statistics
    const winningTrades = trades.filter(t => t.outcome === 'win');
    const losingTrades = trades.filter(t => t.outcome === 'loss');

    const totalProfitLoss = balance - config.initialBalance;
    const totalProfitLossPercent = (totalProfitLoss / config.initialBalance) * 100;
    const winRate = trades.length > 0 ? (winningTrades.length / trades.length) * 100 : 0;

    const averageWin = winningTrades.length > 0
      ? winningTrades.reduce((sum, t) => sum + t.profitLoss, 0) / winningTrades.length
      : 0;

    const averageLoss = losingTrades.length > 0
      ? losingTrades.reduce((sum, t) => sum + t.profitLoss, 0) / losingTrades.length
      : 0;

    const totalWins = winningTrades.reduce((sum, t) => sum + t.profitLoss, 0);
    const totalLosses = Math.abs(losingTrades.reduce((sum, t) => sum + t.profitLoss, 0));
    const profitFactor = totalLosses > 0 ? totalWins / totalLosses : totalWins > 0 ? Infinity : 0;

    // Calculate Sharpe ratio
    const returns = trades.map(t => t.profitLossPercent);
    const avgReturn = returns.length > 0 ? returns.reduce((sum, r) => sum + r, 0) / returns.length : 0;
    const variance = returns.length > 0 
      ? returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length 
      : 0;
    const stdDev = Math.sqrt(variance);
    const sharpeRatio = stdDev > 0 ? (avgReturn * Math.sqrt(252)) / stdDev : 0; // Annualized

    const averageTradeDuration = trades.length > 0
      ? trades.reduce((sum, t) => sum + t.duration, 0) / trades.length
      : 0;

    // Calculate monthly returns
    const monthlyReturns = this.calculateMonthlyReturns(equity);

    return {
      totalTrades: trades.length,
      winningTrades: winningTrades.length,
      losingTrades: losingTrades.length,
      winRate,
      totalProfitLoss,
      totalProfitLossPercent,
      averageWin: averageWin,
      averageLoss: averageLoss,
      profitFactor,
      maxDrawdown,
      maxDrawdownPercent: (maxDrawdown / config.initialBalance) * 100,
      sharpeRatio,
      averageTradeDuration,
      finalBalance: balance,
      equity,
      trades,
      monthlyReturns
    };
  }

  /**
   * Simulate a single trade
   */
  private static async simulateTrade(
    signal: TradingSignal,
    entryCandle: Candle,
    candles: Candle[],
    quantity: number
  ): Promise<BacktestTrade | null> {
    const entryPrice = signal.entryPrice;
    const stopLoss = signal.stopLoss;
    const takeProfit = signal.takeProfit;

    // Find exit point
    const entryIndex = candles.findIndex(c => c.timestamp === entryCandle.timestamp);
    if (entryIndex === -1) return null;

    let exitPrice = entryPrice;
    let exitDate = new Date(entryCandle.timestamp);
    let outcome: 'win' | 'loss' | 'breakeven' = 'breakeven';

    // Simulate trade progression
    for (let i = entryIndex + 1; i < candles.length; i++) {
      const candle = candles[i];
      
      if (signal.signal === 'BUY') {
        if (candle.high >= takeProfit) {
          exitPrice = takeProfit;
          exitDate = new Date(candle.timestamp);
          outcome = 'win';
          break;
        } else if (candle.low <= stopLoss) {
          exitPrice = stopLoss;
          exitDate = new Date(candle.timestamp);
          outcome = 'loss';
          break;
        }
      } else { // SELL
        if (candle.low <= takeProfit) {
          exitPrice = takeProfit;
          exitDate = new Date(candle.timestamp);
          outcome = 'win';
          break;
        } else if (candle.high >= stopLoss) {
          exitPrice = stopLoss;
          exitDate = new Date(candle.timestamp);
          outcome = 'loss';
          break;
        }
      }

      // Exit at end of data if no stop/target hit
      if (i === candles.length - 1) {
        exitPrice = candle.close;
        exitDate = new Date(candle.timestamp);
        outcome = exitPrice === entryPrice ? 'breakeven' : 
                  (signal.signal === 'BUY' && exitPrice > entryPrice) || 
                  (signal.signal === 'SELL' && exitPrice < entryPrice) ? 'win' : 'loss';
      }
    }

    const profitLoss = signal.signal === 'BUY' 
      ? (exitPrice - entryPrice) * quantity
      : (entryPrice - exitPrice) * quantity;

    const profitLossPercent = (profitLoss / (entryPrice * quantity)) * 100;
    const duration = (exitDate.getTime() - entryCandle.timestamp) / (1000 * 60 * 60);

    return {
      entryDate: new Date(entryCandle.timestamp),
      exitDate,
      symbol: signal.symbol,
      signal: signal.signal as 'BUY' | 'SELL',
      entryPrice,
      exitPrice,
      stopLoss,
      takeProfit,
      quantity,
      profitLoss,
      profitLossPercent,
      duration,
      outcome,
      confidenceScore: signal.confidenceScore,
      riskRewardRatio: signal.riskRewardRatio
    };
  }

  /**
   * Calculate monthly returns
   */
  private static calculateMonthlyReturns(equity: { date: Date; balance: number }[]): { month: string; return: number }[] {
    const monthlyData: Record<string, { start: number; end: number }> = {};

    equity.forEach(point => {
      const monthKey = point.date.toISOString().slice(0, 7); // YYYY-MM
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { start: point.balance, end: point.balance };
      } else {
        monthlyData[monthKey].end = point.balance;
      }
    });

    return Object.entries(monthlyData).map(([month, data]) => ({
      month,
      return: ((data.end - data.start) / data.start) * 100
    }));
  }

  /**
   * Generate sample signals for testing
   */
  static generateSampleSignals(candles: Candle[], count: number = 50): TradingSignal[] {
    const signals: TradingSignal[] = [];
    const step = Math.floor(candles.length / count);

    for (let i = 0; i < candles.length - 200; i += step) {
      const candle = candles[i];
      const futureCandles = candles.slice(i + 1, i + 100);
      
      if (futureCandles.length < 50) continue;

      // Simple signal generation based on price movement
      const avgFuturePrice = futureCandles.reduce((sum, c) => sum + c.close, 0) / futureCandles.length;
      const expectedMove = (avgFuturePrice - candle.close) / candle.close;
      
      let signal: 'BUY' | 'SELL' | 'HOLD' = 'HOLD';
      let confidence = 50;

      if (expectedMove > 0.02) { // > 2% expected gain
        signal = 'BUY';
        confidence = Math.min(90, 50 + expectedMove * 1000);
      } else if (expectedMove < -0.02) { // < -2% expected loss
        signal = 'SELL';
        confidence = Math.min(90, 50 + Math.abs(expectedMove) * 1000);
      }

      const stopLoss = signal === 'BUY' 
        ? candle.close * 0.98 
        : candle.close * 1.02;
      
      const takeProfit = signal === 'BUY'
        ? candle.close * 1.04
        : candle.close * 0.96;

      signals.push({
        symbol: 'TEST/USDT',
        signal,
        confidenceScore: confidence,
        entryPrice: candle.close,
        stopLoss,
        takeProfit,
        riskRewardRatio: 2.0,
        timestamp: candle.timestamp,
        marketType: 'crypto',
        reasoning: [`Generated signal based on ${expectedMove > 0 ? 'bullish' : 'bearish'} momentum`],
        trendTimeframe: '1H',
        entryTimeframe: '15M',
        trendDirection: expectedMove > 0 ? 'BULLISH' : 'BEARISH',
        indicators: {
          higher: { ema50: candle.close * 0.99, ema200: candle.close * 0.98, rsi: 55, volumeChange: 0 },
          lower: { ema50: candle.close * 0.995, ema200: candle.close * 0.99, rsi: 52, volumeChange: 0 }
        }
      });

      if (signals.length >= count) break;
    }

    return signals;
  }
}
