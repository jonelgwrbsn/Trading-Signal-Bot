// Technical Indicators Calculation Service

import { Candle, Indicators } from '../types/trading';

export class IndicatorService {
  /**
   * Calculate Exponential Moving Average (EMA)
   */
  static calculateEMA(candles: Candle[], period: number): number {
    if (candles.length < period) {
      return candles[candles.length - 1]?.close || 0;
    }

    const multiplier = 2 / (period + 1);
    
    // Calculate initial SMA
    let ema = candles
      .slice(0, period)
      .reduce((sum, c) => sum + c.close, 0) / period;
    
    // Calculate EMA for remaining candles
    for (let i = period; i < candles.length; i++) {
      ema = (candles[i].close - ema) * multiplier + ema;
    }
    
    return ema;
  }

  /**
   * Calculate Relative Strength Index (RSI)
   */
  static calculateRSI(candles: Candle[], period: number = 14): number {
    if (candles.length < period + 1) {
      return 50; // Neutral
    }

    const changes: number[] = [];
    for (let i = 1; i < candles.length; i++) {
      changes.push(candles[i].close - candles[i - 1].close);
    }

    // Calculate average gains and losses
    let avgGain = 0;
    let avgLoss = 0;

    // Initial averages
    for (let i = 0; i < period; i++) {
      if (changes[i] > 0) {
        avgGain += changes[i];
      } else {
        avgLoss += Math.abs(changes[i]);
      }
    }
    avgGain /= period;
    avgLoss /= period;

    // Smooth with remaining values
    for (let i = period; i < changes.length; i++) {
      if (changes[i] > 0) {
        avgGain = (avgGain * (period - 1) + changes[i]) / period;
        avgLoss = (avgLoss * (period - 1)) / period;
      } else {
        avgGain = (avgGain * (period - 1)) / period;
        avgLoss = (avgLoss * (period - 1) + Math.abs(changes[i])) / period;
      }
    }

    if (avgLoss === 0) return 100;
    
    const rs = avgGain / avgLoss;
    const rsi = 100 - (100 / (1 + rs));
    
    return rsi;
  }

  /**
   * Calculate volume change percentage
   */
  static calculateVolumeChange(candles: Candle[]): number {
    if (candles.length < 2) return 0;
    
    const current = candles[candles.length - 1].volume;
    const previous = candles[candles.length - 2].volume;
    
    return ((current - previous) / previous) * 100;
  }

  /**
   * Calculate all indicators for a given candle set
   */
  static calculateIndicators(candles: Candle[]): Indicators {
    return {
      ema200: this.calculateEMA(candles, 200),
      ema50: this.calculateEMA(candles, 50),
      rsi: this.calculateRSI(candles, 14),
      volumeChange: this.calculateVolumeChange(candles)
    };
  }

  /**
   * Check if current price is near EMA (within percentage)
   */
  static isNearEMA(price: number, ema: number, tolerance: number = 0.5): boolean {
    const percentDiff = Math.abs((price - ema) / ema) * 100;
    return percentDiff <= tolerance;
  }

  /**
   * Detect bullish candle pattern
   */
  static isBullishCandle(candle: Candle): boolean {
    return candle.close > candle.open;
  }

  /**
   * Detect bearish candle pattern
   */
  static isBearishCandle(candle: Candle): boolean {
    return candle.close < candle.open;
  }

  /**
   * Find recent swing high (resistance)
   */
  static findSwingHigh(candles: Candle[], lookback: number = 20): number {
    const recentCandles = candles.slice(-lookback);
    return Math.max(...recentCandles.map(c => c.high));
  }

  /**
   * Find recent swing low (support)
   */
  static findSwingLow(candles: Candle[], lookback: number = 20): number {
    const recentCandles = candles.slice(-lookback);
    return Math.min(...recentCandles.map(c => c.low));
  }
}
