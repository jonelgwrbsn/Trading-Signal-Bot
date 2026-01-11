# API Integration Examples

This document provides complete code examples for integrating real market data APIs.

## Table of Contents
1. [Binance (Cryptocurrency)](#binance-cryptocurrency)
2. [MetaTrader 5 (Forex)](#metatrader-5-forex)
3. [Hybrid Implementation](#hybrid-implementation)
4. [WebSocket Real-Time Data](#websocket-real-time-data)
5. [Error Handling](#error-handling)

---

## Binance (Cryptocurrency)

### Installation

```bash
npm install ccxt
```

### Complete DataService Implementation

Replace `/src/services/dataService.ts` with:

```typescript
import ccxt from 'ccxt';
import { Candle, MarketPair, MarketType } from '../types/trading';

export class DataService {
  private static exchange = new ccxt.binance({
    enableRateLimit: true,
    // Optional: Add API keys for authenticated endpoints
    // apiKey: process.env.BINANCE_API_KEY,
    // secret: process.env.BINANCE_SECRET,
  });

  /**
   * Fetch historical candles from Binance
   */
  static async fetchCandles(
    symbol: string,
    timeframe: string,
    limit: number = 200
  ): Promise<Candle[]> {
    try {
      // Convert timeframe format: '1H' -> '1h', '15M' -> '15m'
      const ccxtTimeframe = timeframe.toLowerCase();
      
      // Fetch OHLCV data
      const ohlcv = await this.exchange.fetchOHLCV(
        symbol,
        ccxtTimeframe,
        undefined,
        limit
      );

      // Transform to our Candle format
      return ohlcv.map(([timestamp, open, high, low, close, volume]) => ({
        timestamp,
        open,
        high,
        low,
        close,
        volume
      }));
    } catch (error) {
      console.error(`Error fetching candles for ${symbol}:`, error);
      throw new Error(`Failed to fetch candles: ${error.message}`);
    }
  }

  /**
   * Get current market price
   */
  static async getCurrentPrice(symbol: string): Promise<number> {
    try {
      const ticker = await this.exchange.fetchTicker(symbol);
      return ticker.last;
    } catch (error) {
      console.error(`Error fetching price for ${symbol}:`, error);
      throw error;
    }
  }

  /**
   * Get market pairs with live data
   */
  static async getMarketPairs(): Promise<MarketPair[]> {
    try {
      const symbols = ['BTC/USDT', 'ETH/USDT'];
      const tickers = await this.exchange.fetchTickers(symbols);

      return symbols.map(symbol => {
        const ticker = tickers[symbol];
        return {
          symbol,
          name: symbol.split('/')[0],
          marketType: 'crypto' as MarketType,
          lastPrice: ticker.last,
          change24h: ticker.percentage || 0
        };
      });
    } catch (error) {
      console.error('Error fetching market pairs:', error);
      // Return default data on error
      return this.getDefaultMarketPairs();
    }
  }

  private static getDefaultMarketPairs(): MarketPair[] {
    return [
      {
        symbol: 'BTC/USDT',
        name: 'Bitcoin',
        marketType: 'crypto',
        lastPrice: 42850.50,
        change24h: 2.34
      },
      {
        symbol: 'ETH/USDT',
        name: 'Ethereum',
        marketType: 'crypto',
        lastPrice: 2245.80,
        change24h: -1.23
      }
    ];
  }
}
```

### Usage Example

```typescript
// Fetch 1-hour candles
const candles = await DataService.fetchCandles('BTC/USDT', '1H', 200);

// Get current price
const price = await DataService.getCurrentPrice('BTC/USDT');

// Get all market data
const markets = await DataService.getMarketPairs();
```

---

## MetaTrader 5 (Forex)

Since MT5 doesn't have a JavaScript API, you need a Python bridge server.

### Step 1: Python Bridge Server

Create `mt5_server.py`:

```python
from flask import Flask, jsonify, request
from flask_cors import CORS
import MetaTrader5 as mt5
import pandas as pd
from datetime import datetime

app = Flask(__name__)
CORS(app)  # Enable CORS for React app

# Initialize MT5
if not mt5.initialize():
    print("MT5 initialization failed")
    print(mt5.last_error())
    quit()

print(f"MT5 initialized. Version: {mt5.version()}")

# Timeframe mapping
TIMEFRAME_MAP = {
    '1M': mt5.TIMEFRAME_M1,
    '5M': mt5.TIMEFRAME_M5,
    '15M': mt5.TIMEFRAME_M15,
    '30M': mt5.TIMEFRAME_M30,
    '1H': mt5.TIMEFRAME_H1,
    '4H': mt5.TIMEFRAME_H4,
    '1D': mt5.TIMEFRAME_D1,
}

@app.route('/api/health', methods=['GET'])
def health_check():
    """Check if MT5 is connected"""
    terminal_info = mt5.terminal_info()
    account_info = mt5.account_info()
    
    return jsonify({
        'status': 'connected',
        'terminal': terminal_info.name if terminal_info else 'Unknown',
        'account': account_info.login if account_info else 'Not logged in',
        'server': account_info.server if account_info else 'N/A'
    })

@app.route('/api/candles/<symbol>/<timeframe>/<int:limit>', methods=['GET'])
def get_candles(symbol, timeframe, limit):
    """Fetch historical candles"""
    try:
        # Get timeframe constant
        tf = TIMEFRAME_MAP.get(timeframe.upper())
        if not tf:
            return jsonify({'error': f'Invalid timeframe: {timeframe}'}), 400

        # Fetch rates
        rates = mt5.copy_rates_from_pos(symbol, tf, 0, limit)
        
        if rates is None or len(rates) == 0:
            error = mt5.last_error()
            return jsonify({
                'error': f'No data for {symbol}',
                'mt5_error': error
            }), 404

        # Convert to DataFrame
        df = pd.DataFrame(rates)
        
        # Format response
        candles = []
        for _, row in df.iterrows():
            candles.append({
                'timestamp': int(row['time'] * 1000),  # Convert to milliseconds
                'open': float(row['open']),
                'high': float(row['high']),
                'low': float(row['low']),
                'close': float(row['close']),
                'volume': int(row['tick_volume'])
            })

        return jsonify(candles)

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/price/<symbol>', methods=['GET'])
def get_current_price(symbol):
    """Get current market price"""
    try:
        tick = mt5.symbol_info_tick(symbol)
        
        if tick is None:
            return jsonify({'error': f'No tick data for {symbol}'}), 404

        return jsonify({
            'symbol': symbol,
            'bid': tick.bid,
            'ask': tick.ask,
            'last': tick.last,
            'timestamp': int(tick.time * 1000)
        })

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/markets', methods=['GET'])
def get_markets():
    """Get forex market pairs with current prices"""
    try:
        symbols = ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD']
        markets = []

        for symbol in symbols:
            tick = mt5.symbol_info_tick(symbol)
            
            if tick:
                # Get 24h change
                rates_day = mt5.copy_rates_from_pos(symbol, mt5.TIMEFRAME_H1, 0, 24)
                change_24h = 0
                
                if rates_day is not None and len(rates_day) > 0:
                    old_close = rates_day[0]['close']
                    new_close = tick.last
                    change_24h = ((new_close - old_close) / old_close) * 100

                markets.append({
                    'symbol': f'{symbol[:3]}/{symbol[3:]}',
                    'name': f'{symbol[:3]}/{symbol[3:]}',
                    'marketType': 'forex',
                    'lastPrice': tick.last,
                    'change24h': change_24h
                })

        return jsonify(markets)

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/symbols', methods=['GET'])
def get_available_symbols():
    """Get all available trading symbols"""
    symbols = mt5.symbols_get()
    
    if symbols is None:
        return jsonify({'error': 'Failed to get symbols'}), 500

    symbol_list = [
        {
            'name': s.name,
            'description': s.description,
            'path': s.path,
            'visible': s.visible
        }
        for s in symbols if s.visible
    ]

    return jsonify(symbol_list)

if __name__ == '__main__':
    print("Starting MT5 API Server...")
    print("Available endpoints:")
    print("  GET /api/health")
    print("  GET /api/candles/<symbol>/<timeframe>/<limit>")
    print("  GET /api/price/<symbol>")
    print("  GET /api/markets")
    print("  GET /api/symbols")
    
    app.run(host='0.0.0.0', port=5000, debug=True)
```

### Step 2: Install Python Dependencies

```bash
pip install flask flask-cors MetaTrader5 pandas
```

### Step 3: Start the Server

```bash
python mt5_server.py
```

### Step 4: React Integration

Update `/src/services/dataService.ts`:

```typescript
export class DataService {
  private static MT5_API_URL = 'http://localhost:5000/api';

  /**
   * Fetch candles from MT5
   */
  static async fetchMT5Candles(
    symbol: string,
    timeframe: string,
    limit: number = 200
  ): Promise<Candle[]> {
    try {
      // Convert symbol format: 'EUR/USD' -> 'EURUSD'
      const mt5Symbol = symbol.replace('/', '');

      const response = await fetch(
        `${this.MT5_API_URL}/candles/${mt5Symbol}/${timeframe}/${limit}`
      );

      if (!response.ok) {
        throw new Error(`MT5 API error: ${response.statusText}`);
      }

      const candles = await response.json();
      return candles;

    } catch (error) {
      console.error('Error fetching MT5 candles:', error);
      throw error;
    }
  }

  /**
   * Get current price from MT5
   */
  static async getMT5CurrentPrice(symbol: string): Promise<number> {
    try {
      const mt5Symbol = symbol.replace('/', '');
      const response = await fetch(
        `${this.MT5_API_URL}/price/${mt5Symbol}`
      );

      if (!response.ok) {
        throw new Error(`MT5 API error: ${response.statusText}`);
      }

      const data = await response.json();
      return data.last;

    } catch (error) {
      console.error('Error fetching MT5 price:', error);
      throw error;
    }
  }

  /**
   * Get MT5 market pairs
   */
  static async getMT5Markets(): Promise<MarketPair[]> {
    try {
      const response = await fetch(`${this.MT5_API_URL}/markets`);

      if (!response.ok) {
        throw new Error(`MT5 API error: ${response.statusText}`);
      }

      return await response.json();

    } catch (error) {
      console.error('Error fetching MT5 markets:', error);
      return [];
    }
  }
}
```

---

## Hybrid Implementation

Combine both Binance (crypto) and MT5 (forex) in one service:

```typescript
import ccxt from 'ccxt';
import { Candle, MarketPair, MarketType } from '../types/trading';

export class DataService {
  private static binance = new ccxt.binance({ enableRateLimit: true });
  private static MT5_API_URL = 'http://localhost:5000/api';

  /**
   * Universal fetch method - auto-detects crypto vs forex
   */
  static async fetchCandles(
    symbol: string,
    timeframe: string,
    limit: number = 200
  ): Promise<Candle[]> {
    const isCrypto = symbol.includes('USDT');

    if (isCrypto) {
      return this.fetchBinanceCandles(symbol, timeframe, limit);
    } else {
      return this.fetchMT5Candles(symbol, timeframe, limit);
    }
  }

  /**
   * Binance candles (Crypto)
   */
  private static async fetchBinanceCandles(
    symbol: string,
    timeframe: string,
    limit: number
  ): Promise<Candle[]> {
    try {
      const ccxtTimeframe = timeframe.toLowerCase();
      const ohlcv = await this.binance.fetchOHLCV(
        symbol,
        ccxtTimeframe,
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
      console.error(`Binance error for ${symbol}:`, error);
      throw error;
    }
  }

  /**
   * MT5 candles (Forex)
   */
  private static async fetchMT5Candles(
    symbol: string,
    timeframe: string,
    limit: number
  ): Promise<Candle[]> {
    try {
      const mt5Symbol = symbol.replace('/', '');
      const response = await fetch(
        `${this.MT5_API_URL}/candles/${mt5Symbol}/${timeframe}/${limit}`
      );

      if (!response.ok) {
        throw new Error(`MT5 API error: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`MT5 error for ${symbol}:`, error);
      throw error;
    }
  }

  /**
   * Get all market pairs (both crypto and forex)
   */
  static async getMarketPairs(): Promise<MarketPair[]> {
    try {
      const [cryptoMarkets, forexMarkets] = await Promise.all([
        this.getBinanceMarkets(),
        this.getMT5Markets()
      ]);

      return [...cryptoMarkets, ...forexMarkets];
    } catch (error) {
      console.error('Error fetching markets:', error);
      return this.getDefaultMarkets();
    }
  }

  private static async getBinanceMarkets(): Promise<MarketPair[]> {
    try {
      const symbols = ['BTC/USDT', 'ETH/USDT'];
      const tickers = await this.binance.fetchTickers(symbols);

      return symbols.map(symbol => {
        const ticker = tickers[symbol];
        return {
          symbol,
          name: symbol.split('/')[0],
          marketType: 'crypto' as MarketType,
          lastPrice: ticker.last,
          change24h: ticker.percentage || 0
        };
      });
    } catch (error) {
      console.error('Binance markets error:', error);
      return [];
    }
  }

  private static async getMT5Markets(): Promise<MarketPair[]> {
    try {
      const response = await fetch(`${this.MT5_API_URL}/markets`);
      if (!response.ok) return [];
      return await response.json();
    } catch (error) {
      console.error('MT5 markets error:', error);
      return [];
    }
  }

  private static getDefaultMarkets(): MarketPair[] {
    return [
      {
        symbol: 'BTC/USDT',
        name: 'Bitcoin',
        marketType: 'crypto',
        lastPrice: 42850.50,
        change24h: 2.34
      },
      {
        symbol: 'ETH/USDT',
        name: 'Ethereum',
        marketType: 'crypto',
        lastPrice: 2245.80,
        change24h: -1.23
      },
      {
        symbol: 'EUR/USD',
        name: 'Euro/US Dollar',
        marketType: 'forex',
        lastPrice: 1.0925,
        change24h: 0.45
      },
      {
        symbol: 'GBP/USD',
        name: 'British Pound/US Dollar',
        marketType: 'forex',
        lastPrice: 1.2745,
        change24h: -0.32
      }
    ];
  }
}
```

---

## WebSocket Real-Time Data

### Binance WebSocket

Create `/src/services/websocketService.ts`:

```typescript
export class WebSocketService {
  private static connections: Map<string, WebSocket> = new Map();

  /**
   * Subscribe to Binance real-time price updates
   */
  static subscribeToBinance(
    symbol: string,
    onUpdate: (price: number) => void
  ): () => void {
    // Convert symbol: 'BTC/USDT' -> 'btcusdt'
    const wsSymbol = symbol.replace('/', '').toLowerCase();
    const url = `wss://stream.binance.com:9443/ws/${wsSymbol}@trade`;

    const ws = new WebSocket(url);

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      onUpdate(parseFloat(data.p)); // Price
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    ws.onclose = () => {
      console.log('WebSocket closed');
    };

    this.connections.set(symbol, ws);

    // Return cleanup function
    return () => {
      ws.close();
      this.connections.delete(symbol);
    };
  }

  /**
   * Subscribe to multiple symbols
   */
  static subscribeToMultiple(
    symbols: string[],
    onUpdate: (symbol: string, price: number) => void
  ): () => void {
    const cleanupFunctions = symbols.map(symbol =>
      this.subscribeToBinance(symbol, (price) => onUpdate(symbol, price))
    );

    // Return function to cleanup all subscriptions
    return () => {
      cleanupFunctions.forEach(cleanup => cleanup());
    };
  }

  /**
   * Close all connections
   */
  static closeAll() {
    this.connections.forEach(ws => ws.close());
    this.connections.clear();
  }
}
```

### Usage in React Component

```typescript
import { useEffect, useState } from 'react';
import { WebSocketService } from '../services/websocketService';

export function LivePriceDisplay() {
  const [prices, setPrices] = useState<Record<string, number>>({});

  useEffect(() => {
    const symbols = ['BTC/USDT', 'ETH/USDT'];

    const cleanup = WebSocketService.subscribeToMultiple(
      symbols,
      (symbol, price) => {
        setPrices(prev => ({ ...prev, [symbol]: price }));
      }
    );

    return cleanup; // Cleanup on unmount
  }, []);

  return (
    <div>
      {Object.entries(prices).map(([symbol, price]) => (
        <div key={symbol}>
          {symbol}: ${price.toFixed(2)}
        </div>
      ))}
    </div>
  );
}
```

---

## Error Handling

### Comprehensive Error Handling Example

```typescript
export class DataService {
  private static MAX_RETRIES = 3;
  private static RETRY_DELAY = 1000; // ms

  /**
   * Fetch with retry logic
   */
  static async fetchCandlesWithRetry(
    symbol: string,
    timeframe: string,
    limit: number = 200,
    retries: number = this.MAX_RETRIES
  ): Promise<Candle[]> {
    try {
      return await this.fetchCandles(symbol, timeframe, limit);
    } catch (error) {
      if (retries > 0) {
        console.warn(`Retry ${this.MAX_RETRIES - retries + 1}/${this.MAX_RETRIES}`);
        await this.delay(this.RETRY_DELAY);
        return this.fetchCandlesWithRetry(symbol, timeframe, limit, retries - 1);
      }
      throw error;
    }
  }

  /**
   * Fetch with fallback to cached data
   */
  static async fetchCandlesWithFallback(
    symbol: string,
    timeframe: string,
    limit: number = 200
  ): Promise<Candle[]> {
    try {
      const candles = await this.fetchCandles(symbol, timeframe, limit);
      
      // Cache successful response
      this.cacheData(symbol, timeframe, candles);
      
      return candles;
    } catch (error) {
      console.error('API error, using cached data:', error);
      
      // Try to use cached data
      const cached = this.getCachedData(symbol, timeframe);
      if (cached) {
        return cached;
      }
      
      // If no cache, use mock data as last resort
      return this.generateMockCandles(symbol, timeframe, limit);
    }
  }

  /**
   * Cache management
   */
  private static cache = new Map<string, { data: Candle[]; timestamp: number }>();
  private static CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  private static cacheData(symbol: string, timeframe: string, data: Candle[]) {
    const key = `${symbol}_${timeframe}`;
    this.cache.set(key, { data, timestamp: Date.now() });
  }

  private static getCachedData(symbol: string, timeframe: string): Candle[] | null {
    const key = `${symbol}_${timeframe}`;
    const cached = this.cache.get(key);
    
    if (!cached) return null;
    
    // Check if cache is expired
    if (Date.now() - cached.timestamp > this.CACHE_TTL) {
      this.cache.delete(key);
      return null;
    }
    
    return cached.data;
  }

  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Health check for APIs
   */
  static async checkAPIHealth(): Promise<{
    binance: boolean;
    mt5: boolean;
  }> {
    const results = {
      binance: false,
      mt5: false
    };

    // Check Binance
    try {
      await this.binance.fetchTime();
      results.binance = true;
    } catch (error) {
      console.error('Binance health check failed:', error);
    }

    // Check MT5
    try {
      const response = await fetch(`${this.MT5_API_URL}/health`);
      results.mt5 = response.ok;
    } catch (error) {
      console.error('MT5 health check failed:', error);
    }

    return results;
  }
}
```

### Display API Status in UI

```typescript
import { useEffect, useState } from 'react';
import { DataService } from '../services/dataService';
import { Badge } from './ui/badge';

export function APIStatusIndicator() {
  const [status, setStatus] = useState({ binance: false, mt5: false });

  useEffect(() => {
    const checkStatus = async () => {
      const health = await DataService.checkAPIHealth();
      setStatus(health);
    };

    checkStatus();
    const interval = setInterval(checkStatus, 30000); // Check every 30s

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex gap-2">
      <Badge variant={status.binance ? 'default' : 'destructive'}>
        Binance: {status.binance ? 'Online' : 'Offline'}
      </Badge>
      <Badge variant={status.mt5 ? 'default' : 'destructive'}>
        MT5: {status.mt5 ? 'Online' : 'Offline'}
      </Badge>
    </div>
  );
}
```

---

## Testing API Integration

### Test Script

Create `/test-api.ts`:

```typescript
import { DataService } from './src/services/dataService';

async function testAPIs() {
  console.log('Testing API Integration...\n');

  // Test 1: Health Check
  console.log('1. Checking API Health...');
  const health = await DataService.checkAPIHealth();
  console.log('Binance:', health.binance ? '✓' : '✗');
  console.log('MT5:', health.mt5 ? '✓' : '✗');
  console.log('');

  // Test 2: Fetch Candles
  console.log('2. Fetching BTC/USDT candles...');
  try {
    const candles = await DataService.fetchCandles('BTC/USDT', '1H', 10);
    console.log(`✓ Received ${candles.length} candles`);
    console.log('Latest:', candles[candles.length - 1]);
  } catch (error) {
    console.log('✗ Error:', error.message);
  }
  console.log('');

  // Test 3: Fetch EUR/USD
  console.log('3. Fetching EUR/USD candles...');
  try {
    const candles = await DataService.fetchCandles('EUR/USD', '1H', 10);
    console.log(`✓ Received ${candles.length} candles`);
    console.log('Latest:', candles[candles.length - 1]);
  } catch (error) {
    console.log('✗ Error:', error.message);
  }
  console.log('');

  // Test 4: Market Pairs
  console.log('4. Fetching market pairs...');
  try {
    const markets = await DataService.getMarketPairs();
    console.log(`✓ Received ${markets.length} markets`);
    markets.forEach(m => {
      console.log(`  ${m.symbol}: $${m.lastPrice} (${m.change24h.toFixed(2)}%)`);
    });
  } catch (error) {
    console.log('✗ Error:', error.message);
  }
}

testAPIs();
```

Run with:
```bash
ts-node test-api.ts
```

---

## Environment Variables

Create `.env` file:

```env
# Binance API (optional for public data)
VITE_BINANCE_API_KEY=your_binance_api_key
VITE_BINANCE_SECRET=your_binance_secret

# MT5 Bridge
VITE_MT5_API_URL=http://localhost:5000/api

# WebSocket URLs
VITE_BINANCE_WS_URL=wss://stream.binance.com:9443/ws

# Feature Flags
VITE_ENABLE_REAL_DATA=true
VITE_ENABLE_WEBSOCKET=true
```

Access in code:
```typescript
const apiKey = import.meta.env.VITE_BINANCE_API_KEY;
const mt5Url = import.meta.env.VITE_MT5_API_URL;
```

---

## Troubleshooting

### Common Issues

1. **CORS Errors**
   - Add CORS headers to your MT5 Python server
   - Use a proxy in development (`vite.config.ts`)

2. **Rate Limiting**
   - Enable rate limiting in CCXT
   - Add delays between requests
   - Use WebSockets for real-time data

3. **MT5 Connection Issues**
   - Ensure MT5 terminal is running
   - Check MT5 login credentials
   - Verify symbol names (use `/api/symbols` endpoint)

4. **Data Gaps**
   - Implement caching
   - Use fallback to mock data
   - Add retry logic

---

**Need help?** Check the main README.md or open an issue on GitHub.
