// Data Fetching Service
// Real market data integration using Binance REST API for cryptocurrency
// Forex data ready for MT5 integration

import { Candle, MarketPair, MarketType } from '../types/trading';

export class DataService {
  private static readonly BINANCE_API_URL = 'https://api.binance.com/api/v3';

  /**
   * Fetch historical candles for a symbol
   * Automatically detects crypto vs forex and routes to appropriate API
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
      // Forex: Use mock data for now, ready for MT5 integration
      return this.fetchMockCandles(symbol, timeframe, limit);
    }
  }

  /**
   * Fetch historical candles from Binance REST API (Cryptocurrency)
   */
  private static async fetchBinanceCandles(
    symbol: string,
    timeframe: string,
    limit: number
  ): Promise<Candle[]> {
    try {
      // Convert timeframe format: '1H' -> '1h', '15M' -> '15m'
      const binanceTimeframe = timeframe.toLowerCase();
      
      // Convert symbol: 'BTC/USDT' -> 'BTCUSDT'
      const binanceSymbol = symbol.replace('/', '');
      
      const url = `${this.BINANCE_API_URL}/klines?symbol=${binanceSymbol}&interval=${binanceTimeframe}&limit=${limit}`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Binance API error: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      // Transform Binance response to our Candle format
      return data.map((item: any[]) => ({
        timestamp: item[0], // Already in milliseconds
        open: parseFloat(item[1]),
        high: parseFloat(item[2]),
        low: parseFloat(item[3]),
        close: parseFloat(item[4]),
        volume: parseFloat(item[5])
      }));
    } catch (error) {
      console.error(`Error fetching Binance candles for ${symbol}:`, error);
      // Fallback to mock data on API error
      return this.fetchMockCandles(symbol, timeframe, limit);
    }
  }

  /**
   * Get current market price
   * Uses real API for crypto, mock for forex
   */
  static async getCurrentPrice(symbol: string): Promise<number> {
    const isCrypto = symbol.includes('USDT');
    
    if (isCrypto) {
      try {
        const binanceSymbol = symbol.replace('/', '');
        const url = `${this.BINANCE_API_URL}/ticker/price?symbol=${binanceSymbol}`;
        
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`Binance API error: ${response.statusText}`);
        }
        
        const data = await response.json();
        return parseFloat(data.price);
      } catch (error) {
        console.error(`Error fetching price for ${symbol}:`, error);
        // Fallback to mock data
        const candles = await this.fetchMockCandles(symbol, '1M', 1);
        return candles[candles.length - 1].close;
      }
    } else {
      // Forex: Use mock data for now
      const candles = await this.fetchMockCandles(symbol, '1M', 1);
      return candles[candles.length - 1].close;
    }
  }

  /**
   * Get market pairs with live data for crypto
   */
  static async getMarketPairs(): Promise<MarketPair[]> {
    try {
      // Get real crypto data from Binance
      const cryptoSymbols = ['BTCUSDT', 'ETHUSDT'];
      const cryptoMarkets: MarketPair[] = [];

      for (const symbol of cryptoSymbols) {
        try {
          // Get 24hr ticker statistics
          const url = `${this.BINANCE_API_URL}/ticker/24hr?symbol=${symbol}`;
          const response = await fetch(url);
          
          if (response.ok) {
            const data = await response.json();
            cryptoMarkets.push({
              symbol: symbol.slice(0, -4) + '/' + symbol.slice(-4), // Convert back to BTC/USDT format
              name: data.symbol.slice(0, -4),
              marketType: 'crypto' as MarketType,
              lastPrice: parseFloat(data.lastPrice),
              change24h: parseFloat(data.priceChangePercent)
            });
          }
        } catch (error) {
          console.error(`Error fetching data for ${symbol}:`, error);
        }
      }

      // Add forex pairs with mock data
      const forexMarkets = [
        {
          symbol: 'EUR/USD',
          name: 'Euro/US Dollar',
          marketType: 'forex' as MarketType,
          lastPrice: 1.0925,
          change24h: 0.45
        },
        {
          symbol: 'GBP/USD',
          name: 'British Pound/US Dollar',
          marketType: 'forex' as MarketType,
          lastPrice: 1.2745,
          change24h: -0.32
        }
      ];

      return [...cryptoMarkets, ...forexMarkets];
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

  // ==================== MOCK DATA GENERATION ====================
  // Used for forex data and fallback when API fails

  private static fetchMockCandles(
    symbol: string,
    timeframe: string,
    limit: number
  ): Candle[] {
    return this.generateMockCandles(symbol, timeframe, limit);
  }

  private static generateMockCandles(
    symbol: string,
    timeframe: string,
    limit: number
  ): Candle[] {
    const candles: Candle[] = [];
    const now = Date.now();
    const interval = this.getTimeframeMillis(timeframe);
    
    // Get base price for symbol
    const basePrice = this.getBasePrice(symbol);
    
    // Generate trend - 70% of the time trending
    const isTrending = Math.random() > 0.3;
    const trendDirection = Math.random() > 0.5 ? 1 : -1;
    
    let currentPrice = basePrice;
    
    for (let i = limit - 1; i >= 0; i--) {
      const timestamp = now - (i * interval);
      
      // Add trend component
      if (isTrending) {
        currentPrice += (basePrice * 0.0002 * trendDirection);
      }
      
      // Add randomness
      const volatility = basePrice * 0.003;
      const change = (Math.random() - 0.5) * volatility;
      currentPrice += change;
      
      const open = currentPrice;
      const high = open + Math.random() * volatility * 0.5;
      const low = open - Math.random() * volatility * 0.5;
      const close = low + Math.random() * (high - low);
      
      // Volume (higher for crypto)
      const baseVolume = symbol.includes('USDT') ? 1000000 : 100000;
      const volume = baseVolume * (0.5 + Math.random());
      
      candles.push({
        timestamp,
        open,
        high,
        low,
        close,
        volume
      });
      
      currentPrice = close;
    }
    
    return candles;
  }

  private static getTimeframeMillis(timeframe: string): number {
    const map: Record<string, number> = {
      '1M': 60 * 1000,
      '5M': 5 * 60 * 1000,
      '15M': 15 * 60 * 1000,
      '1H': 60 * 60 * 1000,
      '4H': 4 * 60 * 60 * 1000,
      '1D': 24 * 60 * 60 * 1000
    };
    return map[timeframe] || 60 * 1000;
  }

  private static getBasePrice(symbol: string): number {
    const prices: Record<string, number> = {
      'BTC/USDT': 42850,
      'ETH/USDT': 2245,
      'EUR/USD': 1.0925,
      'GBP/USD': 1.2745
    };
    return prices[symbol] || 100;
  }
}
