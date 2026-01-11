# Multi-Timeframe Trading Signal Bot

A professional web-based trading signal dashboard for cryptocurrency and forex markets using multi-timeframe trend-following strategy.

![Trading Bot Dashboard](https://img.shields.io/badge/Status-Production%20Ready-success)
![React](https://img.shields.io/badge/React-18.3-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)
![License](https://img.shields.io/badge/License-MIT-green)

## 🎯 Features

- **Multi-Market Support**: BTC/USDT, ETH/USDT (Crypto) + EUR/USD, GBP/USD (Forex)
- **Multi-Timeframe Analysis**: 1H for trend, 15M for entry timing
- **Advanced Strategy**: EMA 200/50, RSI (14), Volume analysis
- **Signal Generation**: BUY / SELL / HOLD signals with confidence scoring
- **Risk Management**: Automatic stop-loss, take-profit, R:R ratio calculation
- **Position Sizing Calculator**: Based on 1-2% account risk
- **Real-Time Updates**: Auto-refresh every 60 seconds
- **Interactive Charts**: Price action with indicator overlays
- **Responsive Design**: Works on desktop and mobile

## 📋 Table of Contents

- [Strategy Logic](#strategy-logic)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [API Integration Guide](#api-integration-guide)
- [Deployment](#deployment)
- [Extending to Telegram](#extending-to-telegram)
- [Configuration](#configuration)

## 🧠 Strategy Logic

### Entry Rules

**BUY Signal Requirements:**
1. ✅ Higher timeframe (1H) price > EMA 200 (bullish trend)
2. ✅ Lower timeframe (15M) pullback toward EMA 50
3. ✅ RSI between 25-35 (oversold bounce zone)
4. ✅ Bullish candle formation
5. ✅ Volume increase (>10% preferred)
6. ✅ Confidence score ≥ 60%

**SELL Signal Requirements:**
1. ✅ Higher timeframe (1H) price < EMA 200 (bearish trend)
2. ✅ Lower timeframe (15M) retracement toward EMA 50
3. ✅ RSI between 65-75 (overbought rejection zone)
4. ✅ Bearish candle formation
5. ✅ Volume increase (>10% preferred)
6. ✅ Confidence score ≥ 60%

### Risk Management

- **Stop Loss**: Placed at recent swing high/low with 0.2% buffer
- **Take Profit**: Minimum 2:1 risk-reward ratio
- **Position Sizing**: Based on 1-2% account risk
- **Formula**: Position Size = (Account Balance × Risk%) / |Entry - Stop Loss|

## 📁 Project Structure

```
/
├── src/
│   ├── types/
│   │   └── trading.ts              # TypeScript interfaces
│   │
│   ├── services/
│   │   ├── dataService.ts          # Data fetching (replace with real APIs)
│   │   ├── indicatorService.ts     # Technical indicator calculations
│   │   └── strategyService.ts      # Trading strategy logic
│   │
│   └── app/
│       ├── components/
│       │   ├── SignalCard.tsx      # Signal summary card
│       │   ├── SignalDetails.tsx   # Detailed signal analysis
│       │   ├── TradingChart.tsx    # Price charts with indicators
│       │   ├── RiskCalculator.tsx  # Position sizing calculator
│       │   └── MarketOverview.tsx  # Market prices overview
│       │
│       └── App.tsx                 # Main application
│
├── package.json
└── README.md
```

### Module Descriptions

#### **1. Data Service** (`/src/services/dataService.ts`)
- Fetches market data (OHLCV candles)
- Currently uses mock data generator
- **TODO**: Replace with real API calls

#### **2. Indicator Service** (`/src/services/indicatorService.ts`)
- Calculates EMA (50, 200)
- Calculates RSI (14)
- Volume change analysis
- Swing high/low detection

#### **3. Strategy Service** (`/src/services/strategyService.ts`)
- Main trading logic
- Signal generation (BUY/SELL/HOLD)
- Confidence scoring (0-100%)
- Risk level calculation
- Position sizing

#### **4. UI Components** (`/src/app/components/`)
- Modular React components
- Responsive design
- Real-time data visualization
- Interactive charts

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ installed
- npm or yarn package manager

### Installation

1. **Clone or download this project**

2. **Install dependencies**
```bash
npm install
```

3. **Run development server**
```bash
npm run dev
```

4. **Open browser**
```
http://localhost:5173
```

### Build for Production

```bash
npm run build
```

The production build will be in the `dist/` folder.

## 🔌 API Integration Guide

### Current State: Mock Data
The app currently uses simulated market data in `/src/services/dataService.ts`. This allows you to test the full functionality without API credentials.

### Connecting to Real APIs

#### **Option 1: Cryptocurrency (Binance via CCXT)**

1. **Install CCXT**
```bash
npm install ccxt
```

2. **Replace `dataService.ts` methods**:

```typescript
import ccxt from 'ccxt';

export class DataService {
  private static exchange = new ccxt.binance({
    // Add API keys if needed (optional for public data)
    // apiKey: 'YOUR_API_KEY',
    // secret: 'YOUR_SECRET',
  });

  static async fetchCandles(
    symbol: string,
    timeframe: string,
    limit: number = 200
  ): Promise<Candle[]> {
    try {
      // Convert symbol format: 'BTC/USDT' works directly
      const ohlcv = await this.exchange.fetchOHLCV(
        symbol,
        timeframe.toLowerCase(), // '1h', '15m'
        undefined,
        limit
      );

      return ohlcv.map(([timestamp, open, high, low, close, volume]) => ({
        timestamp,
        open,
        high,
        low,
        close,
        volume
      }));
    } catch (error) {
      console.error('Error fetching candles:', error);
      throw error;
    }
  }

  static async getCurrentPrice(symbol: string): Promise<number> {
    const ticker = await this.exchange.fetchTicker(symbol);
    return ticker.last;
  }
}
```

#### **Option 2: Forex (MetaTrader 5)**

For MT5, you'll need a Python bridge since MT5 doesn't have a JavaScript API.

**Architecture:**
```
React App (Frontend) <-> Python API Server <-> MetaTrader 5
```

**Python Bridge Setup** (`mt5_bridge.py`):

```python
from flask import Flask, jsonify
import MetaTrader5 as mt5
import pandas as pd

app = Flask(__name__)

# Initialize MT5
if not mt5.initialize():
    print("MT5 initialization failed")
    quit()

@app.route('/api/candles/<symbol>/<timeframe>/<int:limit>')
def get_candles(symbol, timeframe, limit):
    # Map timeframes
    tf_map = {
        '1M': mt5.TIMEFRAME_M1,
        '15M': mt5.TIMEFRAME_M15,
        '1H': mt5.TIMEFRAME_H1,
    }
    
    rates = mt5.copy_rates_from_pos(
        symbol,
        tf_map.get(timeframe, mt5.TIMEFRAME_M15),
        0,
        limit
    )
    
    if rates is None:
        return jsonify({'error': 'Failed to fetch data'}), 500
    
    df = pd.DataFrame(rates)
    candles = df[['time', 'open', 'high', 'low', 'close', 'tick_volume']].to_dict('records')
    
    return jsonify(candles)

if __name__ == '__main__':
    app.run(port=5000)
```

**React Integration**:

```typescript
// In dataService.ts
static async fetchCandles(
  symbol: string,
  timeframe: string,
  limit: number = 200
): Promise<Candle[]> {
  // Convert symbol format for MT5
  const mt5Symbol = symbol.replace('/', '');
  
  const response = await fetch(
    `http://localhost:5000/api/candles/${mt5Symbol}/${timeframe}/${limit}`
  );
  
  const data = await response.json();
  
  return data.map((item: any) => ({
    timestamp: item.time * 1000,
    open: item.open,
    high: item.high,
    low: item.low,
    close: item.close,
    volume: item.tick_volume
  }));
}
```

#### **Option 3: Hybrid Approach**

Combine both crypto and forex:

```typescript
static async fetchCandles(
  symbol: string,
  timeframe: string,
  limit: number = 200
): Promise<Candle[]> {
  if (symbol.includes('USDT')) {
    // Use Binance for crypto
    return this.fetchBinanceCandles(symbol, timeframe, limit);
  } else {
    // Use MT5 for forex
    return this.fetchMT5Candles(symbol, timeframe, limit);
  }
}
```

### WebSocket for Real-Time Updates

For live price updates, implement WebSocket connections:

```typescript
// Binance WebSocket
const ws = new WebSocket('wss://stream.binance.com:9443/ws/btcusdt@trade');

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log('Price:', data.p);
  // Update state
};
```

## 🌐 Deployment

### Option 1: Netlify (Recommended)

1. **Build the project**
```bash
npm run build
```

2. **Deploy to Netlify**
```bash
# Install Netlify CLI
npm install -g netlify-cli

# Deploy
netlify deploy --prod --dir=dist
```

Or use the Netlify web interface to drag & drop the `dist` folder.

### Option 2: Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel --prod
```

### Option 3: Traditional Hosting

Upload the contents of the `dist` folder to any static hosting provider:
- AWS S3 + CloudFront
- GitHub Pages
- Firebase Hosting
- DigitalOcean App Platform

### Environment Variables

Create `.env` file for API keys:

```env
VITE_BINANCE_API_KEY=your_key_here
VITE_BINANCE_SECRET=your_secret_here
VITE_MT5_API_URL=http://your-mt5-bridge-url
```

Access in code:
```typescript
const apiKey = import.meta.env.VITE_BINANCE_API_KEY;
```

## 📱 Extending to Telegram

### Setup Telegram Bot

1. **Create bot with BotFather**
```
/newbot
Follow instructions to get your BOT_TOKEN
```

2. **Install Telegram library**
```bash
npm install node-telegram-bot-api
```

3. **Create Telegram service** (`/src/services/telegramService.ts`):

```typescript
import TelegramBot from 'node-telegram-bot-api';

const bot = new TelegramBot('YOUR_BOT_TOKEN', { polling: true });

export class TelegramService {
  static sendSignal(signal: TradingSignal, chatId: string) {
    const message = `
🔔 *New Trading Signal*

📊 *${signal.symbol}*
Signal: ${signal.signal === 'BUY' ? '🟢 BUY' : '🔴 SELL'}
Confidence: ${signal.confidenceScore}%

💰 Entry: $${signal.entryPrice.toFixed(2)}
🛑 Stop Loss: $${signal.stopLoss.toFixed(2)}
🎯 Take Profit: $${signal.takeProfit.toFixed(2)}
📈 R:R: 1:${signal.riskRewardRatio.toFixed(2)}

⏰ ${new Date().toLocaleString()}
    `;

    bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
  }

  static subscribeToChatId(chatId: string) {
    // Store chat IDs in database
    console.log(`User ${chatId} subscribed`);
  }
}
```

4. **Integrate with signal generation**:

```typescript
// In App.tsx or a background service
const newSignals = await fetchAllSignals();

newSignals.forEach(signal => {
  if (signal.signal !== 'HOLD' && signal.confidenceScore >= 70) {
    // Send to all subscribed users
    subscribers.forEach(chatId => {
      TelegramService.sendSignal(signal, chatId);
    });
  }
});
```

### Telegram Bot Commands

```typescript
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  TelegramService.subscribeToChatId(chatId.toString());
  bot.sendMessage(chatId, 'Welcome! You will receive trading signals.');
});

bot.onText(/\/signals/, async (msg) => {
  const signals = await fetchCurrentSignals();
  // Send signals
});

bot.onText(/\/stop/, (msg) => {
  const chatId = msg.chat.id;
  // Unsubscribe user
  bot.sendMessage(chatId, 'Unsubscribed from signals.');
});
```

## ⚙️ Configuration

### Adjust Strategy Parameters

Edit `/src/services/strategyService.ts`:

```typescript
// RSI thresholds
const RSI_OVERSOLD_MIN = 25;  // Change to 20 for more signals
const RSI_OVERSOLD_MAX = 35;  // Change to 40 for more signals
const RSI_OVERBOUGHT_MIN = 65;
const RSI_OVERBOUGHT_MAX = 75;

// EMA periods
const EMA_TREND = 200;  // Change to 100 for faster trend
const EMA_DYNAMIC = 50;  // Change to 20 for faster entries

// Confidence threshold
const MIN_CONFIDENCE = 60;  // Lower = more signals, higher = fewer but higher quality
```

### Change Timeframes

In `App.tsx`:

```typescript
// Current: 1H and 15M
const higherTFCandles = await DataService.fetchCandles(symbol, '4H', 200);
const lowerTFCandles = await DataService.fetchCandles(symbol, '1H', 200);
```

### Add More Pairs

In `/src/services/dataService.ts`:

```typescript
static getMarketPairs(): MarketPair[] {
  return [
    // Existing pairs
    { symbol: 'BTC/USDT', name: 'Bitcoin', marketType: 'crypto', ... },
    
    // Add new pairs
    { symbol: 'SOL/USDT', name: 'Solana', marketType: 'crypto', ... },
    { symbol: 'USD/JPY', name: 'US Dollar/Japanese Yen', marketType: 'forex', ... },
  ];
}
```

## 📊 Example Output

### Terminal Output (Console Logs)

```
=== TRADING SIGNALS - 2026-01-10 15:30:00 ===

BTC/USDT (CRYPTO) - 1H/15M
├─ Trend: BULLISH
├─ Signal: BUY
├─ Confidence: 85%
├─ Entry: $42,850.50
├─ Stop Loss: $42,450.20
├─ Take Profit: $43,650.80
├─ R:R: 1:2.00
└─ Reasoning:
   ✓ Higher timeframe trend is BULLISH
   ✓ Price near EMA 50 (pullback zone)
   ✓ RSI at 32.5 (oversold bounce zone)
   ✓ Bullish candle formation
   ✓ Volume increased by 15.2%

ETH/USDT (CRYPTO) - 1H/15M
├─ Trend: NEUTRAL
├─ Signal: HOLD
├─ Confidence: 30%
└─ Reasoning:
   ○ Trend is NEUTRAL - waiting for clear direction

EUR/USD (FOREX) - 1H/15M
├─ Trend: BEARISH
├─ Signal: SELL
├─ Confidence: 78%
├─ Entry: 1.09250
├─ Stop Loss: 1.09450
├─ Take Profit: 1.08850
├─ R:R: 1:2.00
└─ Reasoning:
   ✓ Higher timeframe trend is BEARISH
   ✓ Price near EMA 50 (retracement zone)
   ✓ RSI at 68.3 (overbought rejection zone)
   ✓ Bearish candle formation
   ✓ Volume increased by 12.8%
```

## 🛡️ Risk Disclaimer

**IMPORTANT**: This software is for educational purposes only.

- ⚠️ Trading involves substantial risk of loss
- ⚠️ Past performance does not guarantee future results
- ⚠️ Always test strategies on demo accounts first
- ⚠️ Never risk more than you can afford to lose
- ⚠️ Consult with a financial advisor before trading

## 📝 License

MIT License - feel free to use and modify for your own projects.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Support

For questions or issues, please open a GitHub issue.

---

**Built with ❤️ for quantitative traders**
