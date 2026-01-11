// Trading Strategy Logic Service

import { Candle, TradingSignal, SignalType, MarketType } from '../types/trading';
import { IndicatorService } from './indicatorService';

export class StrategyService {
  /**
   * Main strategy execution - Analyze market and generate signal
   */
  static async analyzeSymbol(
    symbol: string,
    marketType: MarketType,
    higherTFCandles: Candle[],
    lowerTFCandles: Candle[]
  ): Promise<TradingSignal> {
    // Calculate indicators for both timeframes
    const higherIndicators = IndicatorService.calculateIndicators(higherTFCandles);
    const lowerIndicators = IndicatorService.calculateIndicators(lowerTFCandles);

    const currentPrice = lowerTFCandles[lowerTFCandles.length - 1].close;
    const currentCandle = lowerTFCandles[lowerTFCandles.length - 1];

    // Determine trend direction on higher timeframe
    const trendDirection = this.detectTrend(currentPrice, higherIndicators.ema200);

    // Generate signal based on strategy rules
    const signalResult = this.generateSignal(
      currentPrice,
      currentCandle,
      higherIndicators,
      lowerIndicators,
      trendDirection
    );

    // Calculate risk management levels
    const { stopLoss, takeProfit, riskRewardRatio } = this.calculateRiskLevels(
      signalResult.signal,
      currentPrice,
      lowerTFCandles
    );

    return {
      symbol,
      marketType,
      timestamp: Date.now(),
      trendTimeframe: '1H',
      entryTimeframe: '15M',
      trendDirection,
      signal: signalResult.signal,
      entryPrice: currentPrice,
      stopLoss,
      takeProfit,
      riskRewardRatio,
      confidenceScore: signalResult.confidence,
      indicators: {
        higher: higherIndicators,
        lower: lowerIndicators
      },
      reasoning: signalResult.reasoning
    };
  }

  /**
   * Detect trend direction based on price vs EMA 200
   */
  private static detectTrend(
    price: number,
    ema200: number
  ): 'BULLISH' | 'BEARISH' | 'NEUTRAL' {
    const diff = ((price - ema200) / ema200) * 100;
    
    if (diff > 0.5) return 'BULLISH';
    if (diff < -0.5) return 'BEARISH';
    return 'NEUTRAL';
  }

  /**
   * Generate trading signal based on strategy rules
   */
  private static generateSignal(
    currentPrice: number,
    currentCandle: Candle,
    higherInd: any,
    lowerInd: any,
    trend: string
  ): { signal: SignalType; confidence: number; reasoning: string[] } {
    const reasoning: string[] = [];
    let confidence = 0;
    let signal: SignalType = 'HOLD';

    // ========== BUY SIGNAL LOGIC ==========
    if (trend === 'BULLISH') {
      reasoning.push('✓ Higher timeframe trend is BULLISH');
      confidence += 25;

      // Check if price is near EMA 50 (pullback)
      if (IndicatorService.isNearEMA(currentPrice, lowerInd.ema50, 1.5)) {
        reasoning.push('✓ Price near EMA 50 (pullback zone)');
        confidence += 20;
      }

      // Check RSI in oversold zone
      if (lowerInd.rsi >= 25 && lowerInd.rsi <= 35) {
        reasoning.push(`✓ RSI at ${lowerInd.rsi.toFixed(1)} (oversold bounce zone)`);
        confidence += 20;
      } else if (lowerInd.rsi < 45) {
        reasoning.push(`○ RSI at ${lowerInd.rsi.toFixed(1)} (acceptable)`);
        confidence += 10;
      }

      // Check for bullish candle
      if (IndicatorService.isBullishCandle(currentCandle)) {
        reasoning.push('✓ Bullish candle formation');
        confidence += 15;
      }

      // Check volume
      if (lowerInd.volumeChange > 10) {
        reasoning.push(`✓ Volume increased by ${lowerInd.volumeChange.toFixed(1)}%`);
        confidence += 20;
      } else if (lowerInd.volumeChange > 0) {
        reasoning.push(`○ Volume slightly up ${lowerInd.volumeChange.toFixed(1)}%`);
        confidence += 5;
      }

      // Generate BUY signal if confidence is high enough
      if (confidence >= 60) {
        signal = 'BUY';
      }
    }
    
    // ========== SELL SIGNAL LOGIC ==========
    else if (trend === 'BEARISH') {
      reasoning.push('✓ Higher timeframe trend is BEARISH');
      confidence += 25;

      // Check if price is near EMA 50 (retracement)
      if (IndicatorService.isNearEMA(currentPrice, lowerInd.ema50, 1.5)) {
        reasoning.push('✓ Price near EMA 50 (retracement zone)');
        confidence += 20;
      }

      // Check RSI in overbought zone
      if (lowerInd.rsi >= 65 && lowerInd.rsi <= 75) {
        reasoning.push(`✓ RSI at ${lowerInd.rsi.toFixed(1)} (overbought rejection zone)`);
        confidence += 20;
      } else if (lowerInd.rsi > 55) {
        reasoning.push(`○ RSI at ${lowerInd.rsi.toFixed(1)} (acceptable)`);
        confidence += 10;
      }

      // Check for bearish candle
      if (IndicatorService.isBearishCandle(currentCandle)) {
        reasoning.push('✓ Bearish candle formation');
        confidence += 15;
      }

      // Check volume
      if (lowerInd.volumeChange > 10) {
        reasoning.push(`✓ Volume increased by ${lowerInd.volumeChange.toFixed(1)}%`);
        confidence += 20;
      } else if (lowerInd.volumeChange > 0) {
        reasoning.push(`○ Volume slightly up ${lowerInd.volumeChange.toFixed(1)}%`);
        confidence += 5;
      }

      // Generate SELL signal if confidence is high enough
      if (confidence >= 60) {
        signal = 'SELL';
      }
    }
    
    // ========== HOLD LOGIC ==========
    else {
      reasoning.push('○ Trend is NEUTRAL - waiting for clear direction');
      confidence = 30;
    }

    // If confidence is too low, default to HOLD
    if (confidence < 60 && signal !== 'HOLD') {
      reasoning.push(`! Confidence too low (${confidence}%) - waiting for better setup`);
      signal = 'HOLD';
    }

    return {
      signal,
      confidence: Math.min(confidence, 100),
      reasoning
    };
  }

  /**
   * Calculate stop loss, take profit, and risk-reward ratio
   */
  private static calculateRiskLevels(
    signal: SignalType,
    entryPrice: number,
    candles: Candle[]
  ): { stopLoss: number; takeProfit: number; riskRewardRatio: number } {
    if (signal === 'HOLD') {
      return {
        stopLoss: 0,
        takeProfit: 0,
        riskRewardRatio: 0
      };
    }

    let stopLoss: number;
    let takeProfit: number;

    if (signal === 'BUY') {
      // Stop loss below recent swing low
      const swingLow = IndicatorService.findSwingLow(candles, 20);
      const buffer = entryPrice * 0.002; // 0.2% buffer
      stopLoss = swingLow - buffer;

      // Take profit based on 2:1 R:R minimum
      const risk = entryPrice - stopLoss;
      takeProfit = entryPrice + (risk * 2);
    } else {
      // SELL signal
      // Stop loss above recent swing high
      const swingHigh = IndicatorService.findSwingHigh(candles, 20);
      const buffer = entryPrice * 0.002; // 0.2% buffer
      stopLoss = swingHigh + buffer;

      // Take profit based on 2:1 R:R minimum
      const risk = stopLoss - entryPrice;
      takeProfit = entryPrice - (risk * 2);
    }

    // Calculate actual R:R ratio
    const risk = Math.abs(entryPrice - stopLoss);
    const reward = Math.abs(takeProfit - entryPrice);
    const riskRewardRatio = risk > 0 ? reward / risk : 0;

    return {
      stopLoss,
      takeProfit,
      riskRewardRatio
    };
  }

  /**
   * Calculate position size based on risk management
   */
  static calculatePositionSize(
    accountBalance: number,
    riskPercentage: number,
    entryPrice: number,
    stopLoss: number
  ): { positionSize: number; dollarRisk: number } {
    const dollarRisk = accountBalance * (riskPercentage / 100);
    const riskPerUnit = Math.abs(entryPrice - stopLoss);
    const positionSize = riskPerUnit > 0 ? dollarRisk / riskPerUnit : 0;

    return {
      positionSize,
      dollarRisk
    };
  }
}
