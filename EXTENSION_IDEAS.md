# Extension Ideas & Advanced Features

Ideas and implementation guides for extending your Trading Signal Bot.

## Table of Contents

1. [Add More Indicators](#add-more-indicators)
2. [Machine Learning Integration](#machine-learning-integration)
3. [Backtesting Engine](#backtesting-engine)
4. [Portfolio Management](#portfolio-management)
5. [Auto-Trading (Use with Caution)](#auto-trading)
6. [Advanced Charting](#advanced-charting)
7. [Social Features](#social-features)
8. [Performance Tracking](#performance-tracking)

---

## Add More Indicators

### MACD (Moving Average Convergence Divergence)

**Add to `/src/services/indicatorService.ts`:**

```typescript
/**
 * Calculate MACD
 */
static calculateMACD(
  candles: Candle[],
  fastPeriod: number = 12,
  slowPeriod: number = 26,
  signalPeriod: number = 9
): { macd: number; signal: number; histogram: number } {
  const fastEMA = this.calculateEMA(candles, fastPeriod);
  const slowEMA = this.calculateEMA(candles, slowPeriod);
  
  const macd = fastEMA - slowEMA;
  
  // Calculate signal line (EMA of MACD)
  const macdLine = candles.map((_, i) => {
    const subset = candles.slice(Math.max(0, i - slowPeriod + 1), i + 1);
    const fast = this.calculateEMA(subset, fastPeriod);
    const slow = this.calculateEMA(subset, slowPeriod);
    return fast - slow;
  });
  
  const signal = macdLine.slice(-signalPeriod).reduce((a, b) => a + b, 0) / signalPeriod;
  const histogram = macd - signal;
  
  return { macd, signal, histogram };
}
```

**Use in strategy:**

```typescript
const macd = IndicatorService.calculateMACD(lowerTFCandles);

// MACD bullish crossover
if (macd.macd > macd.signal && macd.histogram > 0) {
  reasoning.push('✓ MACD bullish crossover');
  confidence += 15;
}
```

### Bollinger Bands

```typescript
/**
 * Calculate Bollinger Bands
 */
static calculateBollingerBands(
  candles: Candle[],
  period: number = 20,
  stdDev: number = 2
): { upper: number; middle: number; lower: number } {
  const closes = candles.slice(-period).map(c => c.close);
  
  // Middle band (SMA)
  const middle = closes.reduce((a, b) => a + b, 0) / period;
  
  // Standard deviation
  const variance = closes.reduce((sum, close) => {
    return sum + Math.pow(close - middle, 2);
  }, 0) / period;
  
  const standardDeviation = Math.sqrt(variance);
  
  return {
    upper: middle + (standardDeviation * stdDev),
    middle: middle,
    lower: middle - (standardDeviation * stdDev)
  };
}
```

### ATR (Average True Range) for Dynamic Stop Loss

```typescript
/**
 * Calculate ATR for dynamic stop loss
 */
static calculateATR(candles: Candle[], period: number = 14): number {
  const trueRanges: number[] = [];
  
  for (let i = 1; i < candles.length; i++) {
    const high = candles[i].high;
    const low = candles[i].low;
    const prevClose = candles[i - 1].close;
    
    const tr = Math.max(
      high - low,
      Math.abs(high - prevClose),
      Math.abs(low - prevClose)
    );
    
    trueRanges.push(tr);
  }
  
  const recent = trueRanges.slice(-period);
  return recent.reduce((a, b) => a + b, 0) / period;
}

// Dynamic stop loss using ATR
static calculateDynamicStopLoss(
  signal: SignalType,
  entryPrice: number,
  candles: Candle[],
  atrMultiplier: number = 2
): number {
  const atr = this.calculateATR(candles);
  
  if (signal === 'BUY') {
    return entryPrice - (atr * atrMultiplier);
  } else {
    return entryPrice + (atr * atrMultiplier);
  }
}
```

### Fibonacci Retracement Levels

```typescript
/**
 * Calculate Fibonacci retracement levels
 */
static calculateFibonacciLevels(
  candles: Candle[],
  lookback: number = 50
): Record<string, number> {
  const recent = candles.slice(-lookback);
  const high = Math.max(...recent.map(c => c.high));
  const low = Math.min(...recent.map(c => c.low));
  const diff = high - low;
  
  return {
    '0.0': high,
    '0.236': high - (diff * 0.236),
    '0.382': high - (diff * 0.382),
    '0.5': high - (diff * 0.5),
    '0.618': high - (diff * 0.618),
    '0.786': high - (diff * 0.786),
    '1.0': low
  };
}
```

---

## Machine Learning Integration

### Sentiment Analysis with News

**Install dependencies:**
```bash
npm install @huggingface/inference
```

**Create `/src/services/sentimentService.ts`:**

```typescript
import { HfInference } from '@huggingface/inference';

export class SentimentService {
  private static hf = new HfInference(process.env.HUGGINGFACE_API_KEY);

  /**
   * Analyze market sentiment from news headlines
   */
  static async analyzeNewsSentiment(symbol: string): Promise<{
    score: number;  // -1 to 1
    label: 'bullish' | 'bearish' | 'neutral';
  }> {
    try {
      // Fetch news headlines (from your news API)
      const headlines = await this.fetchNewsHeadlines(symbol);
      
      // Analyze sentiment
      const results = await Promise.all(
        headlines.map(headline => 
          this.hf.textClassification({
            model: 'ProsusAI/finbert',
            inputs: headline
          })
        )
      );

      // Calculate average sentiment
      const avgScore = results.reduce((sum, result) => {
        const sentiment = result[0];
        if (sentiment.label === 'positive') return sum + sentiment.score;
        if (sentiment.label === 'negative') return sum - sentiment.score;
        return sum;
      }, 0) / results.length;

      return {
        score: avgScore,
        label: avgScore > 0.2 ? 'bullish' : avgScore < -0.2 ? 'bearish' : 'neutral'
      };
    } catch (error) {
      console.error('Sentiment analysis failed:', error);
      return { score: 0, label: 'neutral' };
    }
  }

  private static async fetchNewsHeadlines(symbol: string): Promise<string[]> {
    // Integrate with news API (e.g., NewsAPI, Alpha Vantage)
    return [
      `${symbol} reaches new highs`,
      `Analysts bullish on ${symbol}`,
      // ... more headlines
    ];
  }
}

// Use in strategy
const sentiment = await SentimentService.analyzeNewsSentiment(signal.symbol);
if (sentiment.label === 'bullish' && signal.signal === 'BUY') {
  confidence += 10;
  reasoning.push(`✓ Positive news sentiment (${sentiment.score.toFixed(2)})`);
}
```

### Price Prediction with TensorFlow.js

```bash
npm install @tensorflow/tfjs
```

```typescript
import * as tf from '@tensorflow/tfjs';

export class PredictionService {
  private model: tf.LayersModel | null = null;

  async loadModel() {
    // Load pre-trained model or train your own
    this.model = await tf.loadLayersModel('/models/price-prediction/model.json');
  }

  async predictPrice(candles: Candle[]): Promise<{
    predicted: number;
    confidence: number;
  }> {
    if (!this.model) await this.loadModel();

    // Prepare input features
    const features = this.prepareFeatures(candles);
    const tensor = tf.tensor2d([features]);

    // Predict
    const prediction = this.model!.predict(tensor) as tf.Tensor;
    const result = await prediction.data();

    tensor.dispose();
    prediction.dispose();

    return {
      predicted: result[0],
      confidence: result[1] || 0
    };
  }

  private prepareFeatures(candles: Candle[]): number[] {
    const recent = candles.slice(-50);
    
    return [
      ...recent.map(c => c.close),
      ...recent.map(c => c.volume),
      // Add technical indicators
      IndicatorService.calculateRSI(candles),
      IndicatorService.calculateEMA(candles, 50),
      // ... more features
    ];
  }
}
```

---

## Backtesting Engine

**Create `/src/services/backtestService.ts`:**

```typescript
import { TradingSignal, Candle } from '../types/trading';
import { StrategyService } from './strategyService';

interface BacktestResult {
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  totalProfit: number;
  maxDrawdown: number;
  sharpeRatio: number;
  trades: {
    date: Date;
    signal: TradingSignal;
    entry: number;
    exit: number;
    profit: number;
    result: 'win' | 'loss';
  }[];
}

export class BacktestService {
  /**
   * Backtest strategy on historical data
   */
  static async runBacktest(
    symbol: string,
    startDate: Date,
    endDate: Date,
    initialBalance: number = 10000
  ): Promise<BacktestResult> {
    // Fetch historical data
    const candles = await this.fetchHistoricalData(symbol, startDate, endDate);
    
    let balance = initialBalance;
    let maxBalance = initialBalance;
    let maxDrawdown = 0;
    const trades: any[] = [];
    
    // Walk through history
    for (let i = 200; i < candles.length; i++) {
      const higherTF = candles.slice(i - 200, i);
      const lowerTF = candles.slice(i - 200, i);
      
      // Generate signal
      const signal = await StrategyService.analyzeSymbol(
        symbol,
        'crypto',
        higherTF,
        lowerTF
      );
      
      if (signal.signal !== 'HOLD') {
        // Simulate trade
        const result = this.simulateTrade(
          signal,
          candles.slice(i, i + 100), // Future candles
          balance
        );
        
        trades.push(result);
        balance += result.profit;
        
        maxBalance = Math.max(maxBalance, balance);
        const drawdown = (maxBalance - balance) / maxBalance;
        maxDrawdown = Math.max(maxDrawdown, drawdown);
      }
    }
    
    const winningTrades = trades.filter(t => t.result === 'win');
    const losingTrades = trades.filter(t => t.result === 'loss');
    
    return {
      totalTrades: trades.length,
      winningTrades: winningTrades.length,
      losingTrades: losingTrades.length,
      winRate: (winningTrades.length / trades.length) * 100,
      totalProfit: balance - initialBalance,
      maxDrawdown: maxDrawdown * 100,
      sharpeRatio: this.calculateSharpeRatio(trades),
      trades
    };
  }

  private static simulateTrade(
    signal: TradingSignal,
    futureCandles: Candle[],
    balance: number
  ): any {
    const positionSize = (balance * 0.01) / Math.abs(signal.entryPrice - signal.stopLoss);
    
    for (const candle of futureCandles) {
      // Check stop loss
      if (signal.signal === 'BUY' && candle.low <= signal.stopLoss) {
        return {
          date: new Date(candle.timestamp),
          signal,
          entry: signal.entryPrice,
          exit: signal.stopLoss,
          profit: (signal.stopLoss - signal.entryPrice) * positionSize,
          result: 'loss'
        };
      }
      
      // Check take profit
      if (signal.signal === 'BUY' && candle.high >= signal.takeProfit) {
        return {
          date: new Date(candle.timestamp),
          signal,
          entry: signal.entryPrice,
          exit: signal.takeProfit,
          profit: (signal.takeProfit - signal.entryPrice) * positionSize,
          result: 'win'
        };
      }
      
      // Similar for SELL signals...
    }
    
    // Exit at last candle
    const lastCandle = futureCandles[futureCandles.length - 1];
    const profit = (lastCandle.close - signal.entryPrice) * positionSize;
    
    return {
      date: new Date(lastCandle.timestamp),
      signal,
      entry: signal.entryPrice,
      exit: lastCandle.close,
      profit,
      result: profit > 0 ? 'win' : 'loss'
    };
  }

  private static calculateSharpeRatio(trades: any[]): number {
    if (trades.length === 0) return 0;
    
    const returns = trades.map(t => t.profit);
    const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
    
    const variance = returns.reduce((sum, ret) => {
      return sum + Math.pow(ret - avgReturn, 2);
    }, 0) / returns.length;
    
    const stdDev = Math.sqrt(variance);
    
    return stdDev === 0 ? 0 : avgReturn / stdDev;
  }

  private static async fetchHistoricalData(
    symbol: string,
    startDate: Date,
    endDate: Date
  ): Promise<Candle[]> {
    // Implement historical data fetching
    // This would use your data service with date ranges
    return [];
  }
}
```

**UI Component:**

```typescript
import { BacktestService } from '../../services/backtestService';

export function BacktestPanel() {
  const [results, setResults] = useState<BacktestResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const runBacktest = async () => {
    setIsRunning(true);
    const result = await BacktestService.runBacktest(
      'BTC/USDT',
      new Date('2023-01-01'),
      new Date('2024-01-01')
    );
    setResults(result);
    setIsRunning(false);
  };

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">Strategy Backtesting</h3>
      
      <Button onClick={runBacktest} disabled={isRunning}>
        {isRunning ? 'Running...' : 'Run Backtest'}
      </Button>

      {results && (
        <div className="mt-4 space-y-2">
          <div>Total Trades: {results.totalTrades}</div>
          <div>Win Rate: {results.winRate.toFixed(2)}%</div>
          <div>Total Profit: ${results.totalProfit.toFixed(2)}</div>
          <div>Max Drawdown: {results.maxDrawdown.toFixed(2)}%</div>
          <div>Sharpe Ratio: {results.sharpeRatio.toFixed(2)}</div>
        </div>
      )}
    </Card>
  );
}
```

---

## Portfolio Management

**Track multiple positions:**

```typescript
interface Position {
  id: string;
  symbol: string;
  signal: TradingSignal;
  entryTime: Date;
  entryPrice: number;
  positionSize: number;
  currentPrice: number;
  unrealizedPnL: number;
  status: 'open' | 'closed';
}

export class PortfolioService {
  private positions: Position[] = [];

  /**
   * Open a new position
   */
  openPosition(signal: TradingSignal, positionSize: number): Position {
    const position: Position = {
      id: crypto.randomUUID(),
      symbol: signal.symbol,
      signal,
      entryTime: new Date(),
      entryPrice: signal.entryPrice,
      positionSize,
      currentPrice: signal.entryPrice,
      unrealizedPnL: 0,
      status: 'open'
    };

    this.positions.push(position);
    return position;
  }

  /**
   * Update position with current price
   */
  updatePosition(id: string, currentPrice: number) {
    const position = this.positions.find(p => p.id === id);
    if (!position) return;

    position.currentPrice = currentPrice;
    
    if (position.signal.signal === 'BUY') {
      position.unrealizedPnL = (currentPrice - position.entryPrice) * position.positionSize;
    } else {
      position.unrealizedPnL = (position.entryPrice - currentPrice) * position.positionSize;
    }

    // Auto-close at TP/SL
    if (this.shouldClose(position)) {
      this.closePosition(id);
    }
  }

  private shouldClose(position: Position): boolean {
    const { signal, currentPrice } = position;
    
    if (signal.signal === 'BUY') {
      return currentPrice <= signal.stopLoss || currentPrice >= signal.takeProfit;
    } else {
      return currentPrice >= signal.stopLoss || currentPrice <= signal.takeProfit;
    }
  }

  closePosition(id: string) {
    const position = this.positions.find(p => p.id === id);
    if (position) {
      position.status = 'closed';
    }
  }

  /**
   * Get portfolio summary
   */
  getSummary() {
    const openPositions = this.positions.filter(p => p.status === 'open');
    const totalPnL = openPositions.reduce((sum, p) => sum + p.unrealizedPnL, 0);
    
    return {
      totalPositions: openPositions.length,
      totalPnL,
      positions: openPositions
    };
  }
}
```

---

## Auto-Trading (Use with Caution!)

⚠️ **WARNING**: Auto-trading is risky. Only use on paper trading accounts first.

```typescript
import ccxt from 'ccxt';

export class AutoTradingService {
  private exchange: ccxt.Exchange;
  private isEnabled: boolean = false;

  constructor(apiKey: string, secret: string) {
    this.exchange = new ccxt.binance({
      apiKey,
      secret,
      enableRateLimit: true
    });
  }

  /**
   * Execute a trading signal (PAPER TRADING ONLY!)
   */
  async executeSignal(signal: TradingSignal, positionSize: number) {
    if (!this.isEnabled) {
      console.warn('Auto-trading is disabled');
      return;
    }

    try {
      // Create order
      const order = await this.exchange.createOrder(
        signal.symbol,
        'limit',
        signal.signal.toLowerCase(),
        positionSize,
        signal.entryPrice
      );

      console.log('Order placed:', order);

      // Set stop loss
      await this.exchange.createOrder(
        signal.symbol,
        'stop_loss_limit',
        signal.signal === 'BUY' ? 'sell' : 'buy',
        positionSize,
        signal.stopLoss
      );

      // Set take profit
      await this.exchange.createOrder(
        signal.symbol,
        'limit',
        signal.signal === 'BUY' ? 'sell' : 'buy',
        positionSize,
        signal.takeProfit
      );

      return order;
    } catch (error) {
      console.error('Failed to execute trade:', error);
      throw error;
    }
  }

  enableAutoTrading(enable: boolean) {
    this.isEnabled = enable;
    console.log('Auto-trading', enable ? 'ENABLED' : 'DISABLED');
  }
}
```

---

## Advanced Charting

### Candlestick Chart with TradingView Widget

```typescript
import { useEffect, useRef } from 'react';

export function TradingViewChart({ symbol }: { symbol: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/tv.js';
    script.async = true;
    script.onload = () => {
      if (containerRef.current) {
        new (window as any).TradingView.widget({
          container_id: containerRef.current.id,
          symbol: symbol.replace('/', ''),
          interval: '15',
          theme: 'dark',
          style: '1',
          locale: 'en',
          toolbar_bg: '#f1f3f6',
          enable_publishing: false,
          hide_side_toolbar: false,
          allow_symbol_change: true,
          studies: [
            'RSI@tv-basicstudies',
            'MAExp@tv-basicstudies'
          ]
        });
      }
    };
    document.head.appendChild(script);

    return () => {
      document.head.removeChild(script);
    };
  }, [symbol]);

  return <div id="tradingview_chart" ref={containerRef} className="h-[500px]" />;
}
```

---

## Social Features

### Signal Sharing

```typescript
export class SocialService {
  /**
   * Share signal on Twitter
   */
  static shareOnTwitter(signal: TradingSignal) {
    const text = `🚀 ${signal.signal} Signal: ${signal.symbol}
Confidence: ${signal.confidenceScore}%
Entry: $${signal.entryPrice.toFixed(2)}
Target: $${signal.takeProfit.toFixed(2)}
#Trading #Crypto`;

    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  }

  /**
   * Copy signal to clipboard
   */
  static async copySignal(signal: TradingSignal) {
    const text = this.formatForSharing(signal);
    await navigator.clipboard.writeText(text);
  }

  private static formatForSharing(signal: TradingSignal): string {
    return `
${signal.signal} ${signal.symbol}
Confidence: ${signal.confidenceScore}%
Entry: $${signal.entryPrice}
SL: $${signal.stopLoss}
TP: $${signal.takeProfit}
R:R: 1:${signal.riskRewardRatio}
    `.trim();
  }
}
```

---

## Performance Tracking

```typescript
interface TradeRecord {
  id: string;
  signal: TradingSignal;
  entry: { price: number; time: Date };
  exit?: { price: number; time: Date; reason: 'TP' | 'SL' | 'manual' };
  profit?: number;
  status: 'open' | 'closed';
}

export class PerformanceTracker {
  private trades: TradeRecord[] = [];

  recordTrade(signal: TradingSignal) {
    this.trades.push({
      id: crypto.randomUUID(),
      signal,
      entry: { price: signal.entryPrice, time: new Date() },
      status: 'open'
    });
  }

  closeTrade(id: string, exitPrice: number, reason: 'TP' | 'SL' | 'manual') {
    const trade = this.trades.find(t => t.id === id);
    if (!trade) return;

    trade.exit = { price: exitPrice, time: new Date(), reason };
    trade.status = 'closed';
    
    const diff = trade.signal.signal === 'BUY' 
      ? exitPrice - trade.entry.price 
      : trade.entry.price - exitPrice;
    
    trade.profit = diff;
  }

  getStatistics() {
    const closed = this.trades.filter(t => t.status === 'closed');
    const wins = closed.filter(t => t.profit! > 0);
    const losses = closed.filter(t => t.profit! <= 0);
    
    return {
      totalTrades: closed.length,
      wins: wins.length,
      losses: losses.length,
      winRate: (wins.length / closed.length) * 100,
      avgWin: wins.reduce((sum, t) => sum + t.profit!, 0) / wins.length,
      avgLoss: losses.reduce((sum, t) => sum + t.profit!, 0) / losses.length,
      totalProfit: closed.reduce((sum, t) => sum + t.profit!, 0),
      bestTrade: Math.max(...closed.map(t => t.profit!)),
      worstTrade: Math.min(...closed.map(t => t.profit!))
    };
  }
}
```

---

**These extensions will take your trading bot to the next level! Start with what you need most and build incrementally. 🚀**
