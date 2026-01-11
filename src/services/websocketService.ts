// WebSocket Service for Real-Time Market Data
// Provides live price updates using Binance WebSocket API

export interface PriceUpdate {
  symbol: string;
  price: number;
  timestamp: number;
  change24h?: number;
}

export class WebSocketService {
  private static connections: Map<string, WebSocket> = new Map();
  private static callbacks: Map<string, (update: PriceUpdate) => void> = new Map();
  private static priceCache: Map<string, PriceUpdate> = new Map();
  private static reconnectAttempts: Map<string, number> = new Map();
  private static readonly MAX_RECONNECT_ATTEMPTS = 5;

  /**
   * Subscribe to Binance real-time price updates
   * @param symbol Trading symbol (e.g., 'BTC/USDT')
   * @param onUpdate Callback function when price updates
   * @returns Cleanup function to unsubscribe
   */
  static subscribeToBinance(
    symbol: string,
    onUpdate: (update: PriceUpdate) => void
  ): () => void {
    // Convert symbol: 'BTC/USDT' -> 'btcusdt'
    const wsSymbol = symbol.replace('/', '').toLowerCase();
    const url = `wss://stream.binance.com:9443/ws/${wsSymbol}@trade`;

    const ws = new WebSocket(url);

    ws.onopen = () => {
      console.log(`🔌 WebSocket connected for ${symbol}`);
      this.reconnectAttempts.set(symbol, 0);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        const price = parseFloat(data.p); // Price from trade stream
        const timestamp = Date.now();
        
        // Calculate 24h change if we have previous price
        const previousUpdate = this.priceCache.get(symbol);
        let change24h = 0;
        
        if (previousUpdate) {
          const timeDiff = timestamp - previousUpdate.timestamp;
          if (timeDiff >= 24 * 60 * 60 * 1000) { // 24 hours passed
            change24h = ((price - previousUpdate.price) / previousUpdate.price) * 100;
          }
        }
        
        const update: PriceUpdate = {
          symbol,
          price,
          timestamp,
          change24h
        };
        
        // Update cache
        this.priceCache.set(symbol, update);
        
        // Notify subscribers
        onUpdate(update);
      } catch (error) {
        console.error('❌ Error parsing WebSocket message:', error);
      }
    };

    ws.onerror = (error) => {
      console.error(`❌ WebSocket error for ${symbol}:`, error);
    };

    ws.onclose = (event) => {
      console.log(`🔌 WebSocket closed for ${symbol}. Code: ${event.code}`);
      
      // Auto-reconnect with exponential backoff
      const attempts = this.reconnectAttempts.get(symbol) || 0;
      if (attempts < this.MAX_RECONNECT_ATTEMPTS) {
        const delay = Math.min(1000 * Math.pow(2, attempts), 30000); // Max 30s
        console.log(`🔄 Reconnecting to ${symbol} in ${delay}ms (attempt ${attempts + 1})`);
        
        setTimeout(() => {
          this.reconnectAttempts.set(symbol, attempts + 1);
          if (this.callbacks.has(symbol)) {
            this.subscribeToBinance(symbol, this.callbacks.get(symbol)!);
          }
        }, delay);
      } else {
        console.error(`❌ Max reconnection attempts reached for ${symbol}`);
      }
    };

    // Store connection and callback
    this.connections.set(symbol, ws);
    this.callbacks.set(symbol, onUpdate);

    // Return cleanup function
    return () => {
      ws.close();
      this.connections.delete(symbol);
      this.callbacks.delete(symbol);
      this.priceCache.delete(symbol);
      this.reconnectAttempts.delete(symbol);
    };
  }

  /**
   * Subscribe to multiple symbols
   * @param symbols Array of trading symbols
   * @param onUpdate Callback with symbol and price
   * @returns Cleanup function to unsubscribe all
   */
  static subscribeToMultiple(
    symbols: string[],
    onUpdate: (update: PriceUpdate) => void
  ): () => void {
    const cleanupFunctions = symbols.map(symbol =>
      this.subscribeToBinance(symbol, (update) => onUpdate(update))
    );

    // Return function to cleanup all subscriptions
    return () => {
      cleanupFunctions.forEach(cleanup => cleanup());
    };
  }

  /**
   * Get latest cached price for a symbol
   */
  static getLatestPrice(symbol: string): PriceUpdate | null {
    return this.priceCache.get(symbol) || null;
  }

  /**
   * Get all cached prices
   */
  static getAllPrices(): Record<string, PriceUpdate> {
    const result: Record<string, PriceUpdate> = {};
    this.priceCache.forEach((update, symbol) => {
      result[symbol] = update;
    });
    return result;
  }

  /**
   * Check if WebSocket is connected for a symbol
   */
  static isConnected(symbol: string): boolean {
    const ws = this.connections.get(symbol);
    return ws?.readyState === WebSocket.OPEN;
  }

  /**
   * Get connection status for all symbols
   */
  static getConnectionStatus(): Record<string, 'connected' | 'connecting' | 'disconnected'> {
    const status: Record<string, 'connected' | 'connecting' | 'disconnected'> = {};
    this.connections.forEach((ws, symbol) => {
      if (ws.readyState === WebSocket.OPEN) {
        status[symbol] = 'connected';
      } else if (ws.readyState === WebSocket.CONNECTING) {
        status[symbol] = 'connecting';
      } else {
        status[symbol] = 'disconnected';
      }
    });
    return status;
  }

  /**
   * Close all WebSocket connections
   */
  static closeAll() {
    this.connections.forEach(ws => ws.close());
    this.connections.clear();
    this.callbacks.clear();
    this.priceCache.clear();
    this.reconnectAttempts.clear();
  }

  /**
   * Reconnect all active subscriptions
   */
  static reconnectAll() {
    const callbacks = new Map(this.callbacks);
    this.closeAll();
    
    callbacks.forEach((callback, symbol) => {
      this.subscribeToBinance(symbol, callback);
    });
  }

  /**
   * Get connection statistics
   */
  static getStats() {
    return {
      totalConnections: this.connections.size,
      connectedSymbols: Array.from(this.connections.entries())
        .filter(([_, ws]) => ws.readyState === WebSocket.OPEN)
        .map(([symbol]) => symbol),
      cachedPrices: this.priceCache.size,
      reconnectAttempts: Object.fromEntries(this.reconnectAttempts)
    };
  }
}
