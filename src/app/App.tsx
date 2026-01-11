import { useState, useEffect } from 'react';
import { TradingSignal, MarketPair, Candle } from '../types/trading';
import { DataService } from '../services/dataService';
import { StrategyService } from '../services/strategyService';
import { WebSocketService, PriceUpdate } from '../services/websocketService';
import { SignalHistoryService } from '../services/signalHistoryService';
import { NotificationService } from '../services/notificationService';
import { BRAND } from '../config/brand';
import { SignalCard } from './components/SignalCard';
import { SignalDetails } from './components/SignalDetails';
import { TradingChart } from './components/TradingChart';
import { RiskCalculator } from './components/RiskCalculator';
import { MarketOverview } from './components/MarketOverview';
import { SignalHistory } from './components/SignalHistory';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { Button } from './components/ui/button';
import { Badge } from './components/ui/badge';
import { RefreshCw, TrendingUp, BarChart3, AlertCircle, Wifi, WifiOff, History } from 'lucide-react';

export default function App() {
  const [signals, setSignals] = useState<TradingSignal[]>([]);
  const [selectedSignal, setSelectedSignal] = useState<TradingSignal | null>(null);
  const [markets, setMarkets] = useState<MarketPair[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [candleData, setCandleData] = useState<{
    higher: Candle[];
    lower: Candle[];
  }>({ higher: [], lower: [] });
  const [livePrices, setLivePrices] = useState<Record<string, PriceUpdate>>({});
  const [wsStatus, setWsStatus] = useState<Record<string, 'connected' | 'connecting' | 'disconnected'>>({});
  const [showHistory, setShowHistory] = useState(false);

  // Initialize services
  useEffect(() => {
    SignalHistoryService.initialize();
    NotificationService.initialize();
  }, []);

  // Initialize markets and WebSocket connections
  useEffect(() => {
    const initializeMarkets = async () => {
      try {
        const marketData = await DataService.getMarketPairs();
        setMarkets(marketData);
        
        // Subscribe to real-time price updates for crypto pairs
        const cryptoSymbols = marketData
          .filter(m => m.marketType === 'crypto')
          .map(m => m.symbol);
        
        if (cryptoSymbols.length > 0) {
          const cleanup = WebSocketService.subscribeToMultiple(
            cryptoSymbols,
            (update) => {
              setLivePrices(prev => ({ ...prev, [update.symbol]: update }));
              
              // Update market data with live price
              setMarkets(prev => prev.map(market => 
                market.symbol === update.symbol 
                  ? { ...market, lastPrice: update.price, change24h: update.change24h || market.change24h }
                  : market
              ));
            }
          );
          
          // Update WebSocket status
          const updateStatus = () => {
            setWsStatus(WebSocketService.getConnectionStatus());
          };
          
          const statusInterval = setInterval(updateStatus, 1000);
          
          return () => {
            cleanup();
            clearInterval(statusInterval);
          };
        }
      } catch (error) {
        console.error('Error initializing markets:', error);
      }
    };
    
    const cleanup = initializeMarkets();
    
    return () => {
      if (cleanup && typeof cleanup.then === 'function') {
        cleanup.then(fn => fn?.());
      }
    };
  }, []);

  // Fetch signals on mount and every 60 seconds
  useEffect(() => {
    fetchAllSignals();
    
    const interval = setInterval(() => {
      fetchAllSignals();
    }, 60000); // Update every 60 seconds

    return () => clearInterval(interval);
  }, []);

  // Fetch candle data when signal is selected
  useEffect(() => {
    if (selectedSignal) {
      fetchCandleData(selectedSignal.symbol);
    }
  }, [selectedSignal]);

  const fetchAllSignals = async () => {
    setIsLoading(true);
    
    try {
      const marketPairs = await DataService.getMarketPairs();
      const newSignals: TradingSignal[] = [];

      for (const market of marketPairs) {
        // Fetch data for both timeframes
        const higherTFCandles = await DataService.fetchCandles(market.symbol, '1H', 200);
        const lowerTFCandles = await DataService.fetchCandles(market.symbol, '15M', 200);

        // Generate signal
        const signal = await StrategyService.analyzeSymbol(
          market.symbol,
          market.marketType,
          higherTFCandles,
          lowerTFCandles
        );

        newSignals.push(signal);
      }

      setSignals(newSignals);
      setLastUpdate(new Date());
      
      // Add signals to history and send notifications
      newSignals.forEach(signal => {
        SignalHistoryService.addSignal(signal);
        
        // Send notification for high-confidence signals
        if (signal.confidenceScore >= 70 && signal.signal !== 'HOLD') {
          NotificationService.showSignalNotification(signal);
        }
      });
      
      // Auto-select first non-HOLD signal or first signal
      const activeSignal = newSignals.find(s => s.signal !== 'HOLD') || newSignals[0];
      if (activeSignal && !selectedSignal) {
        setSelectedSignal(activeSignal);
      }
    } catch (error) {
      console.error('Error fetching signals:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCandleData = async (symbol: string) => {
    const higher = await DataService.fetchCandles(symbol, '1H', 100);
    const lower = await DataService.fetchCandles(symbol, '15M', 100);
    setCandleData({ higher, lower });
  };

  const handleRefresh = () => {
    fetchAllSignals();
  };

  const buySignals = signals.filter(s => s.signal === 'BUY');
  const sellSignals = signals.filter(s => s.signal === 'SELL');
  const holdSignals = signals.filter(s => s.signal === 'HOLD');

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Header */}
      <header className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <TrendingUp className="w-6 h-6" style={{ color: BRAND.primaryColor }} />
                {BRAND.name}
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                {BRAND.tagline} • Real-time Market Analysis
              </p>
            </div>
            
            <div className="flex items-center gap-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowHistory(!showHistory)}
                className="flex items-center gap-2"
              >
                <History className="w-4 h-4" />
                {showHistory ? 'Hide' : 'Show'} History
              </Button>
              
              <div className="flex items-center gap-2">
                <div className="text-right text-sm">
                  <div className="text-gray-600">Live Prices</div>
                  <div className="flex items-center gap-1">
                    {Object.values(wsStatus).some(status => status === 'connected') ? (
                      <>
                        <Wifi className="w-3 h-3 text-green-500" />
                        <span className="text-green-600 text-xs font-mono">
                          {Object.values(wsStatus).filter(s => s === 'connected').length} Connected
                        </span>
                      </>
                    ) : (
                      <>
                        <WifiOff className="w-3 h-3 text-gray-400" />
                        <span className="text-gray-500 text-xs font-mono">Offline</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="text-right text-sm">
                <div className="text-gray-600">Last Update</div>
                <div className="font-mono">{lastUpdate.toLocaleTimeString()}</div>
              </div>
              
              <Button
                onClick={handleRefresh}
                disabled={isLoading}
                className="flex items-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>

          {/* Signal Summary */}
          <div className="flex items-center gap-4 mt-4">
            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 px-3 py-1">
              BUY: {buySignals.length}
            </Badge>
            <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 px-3 py-1">
              SELL: {sellSignals.length}
            </Badge>
            <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200 px-3 py-1">
              HOLD: {holdSignals.length}
            </Badge>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* Signal History */}
        {showHistory && (
          <div className="mb-6">
            <SignalHistory />
          </div>
        )}

        {/* Market Overview */}
        <div className="mb-6">
          <MarketOverview markets={markets} />
        </div>

        {/* Signals Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Signal Cards */}
          <div className="lg:col-span-1 space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 className="w-5 h-5" />
              <h2 className="font-semibold text-lg">Active Signals</h2>
            </div>
            
            {isLoading && signals.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2" />
                <p>Analyzing markets...</p>
              </div>
            ) : (
              signals.map((signal) => (
                <SignalCard
                  key={signal.symbol}
                  signal={signal}
                  onClick={() => setSelectedSignal(signal)}
                />
              ))
            )}
          </div>

          {/* Right Column - Selected Signal Details */}
          <div className="lg:col-span-2 space-y-6">
            {selectedSignal ? (
              <>
                <Tabs defaultValue="details" className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="details">Details</TabsTrigger>
                    <TabsTrigger value="charts">Charts</TabsTrigger>
                    <TabsTrigger value="risk">Risk Management</TabsTrigger>
                  </TabsList>

                  <TabsContent value="details" className="mt-4">
                    <SignalDetails signal={selectedSignal} />
                  </TabsContent>

                  <TabsContent value="charts" className="mt-4 space-y-4">
                    <TradingChart
                      candles={candleData.higher}
                      symbol={selectedSignal.symbol}
                      timeframe="1H"
                      ema50={selectedSignal.indicators.higher.ema50}
                      ema200={selectedSignal.indicators.higher.ema200}
                    />
                    
                    <TradingChart
                      candles={candleData.lower}
                      symbol={selectedSignal.symbol}
                      timeframe="15M"
                      ema50={selectedSignal.indicators.lower.ema50}
                      ema200={selectedSignal.indicators.lower.ema200}
                      entryPrice={selectedSignal.signal !== 'HOLD' ? selectedSignal.entryPrice : undefined}
                      stopLoss={selectedSignal.signal !== 'HOLD' ? selectedSignal.stopLoss : undefined}
                      takeProfit={selectedSignal.signal !== 'HOLD' ? selectedSignal.takeProfit : undefined}
                    />
                  </TabsContent>

                  <TabsContent value="risk" className="mt-4">
                    <RiskCalculator signal={selectedSignal} />
                  </TabsContent>
                </Tabs>
              </>
            ) : (
              <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-12 text-center">
                <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No Signal Selected</h3>
                <p className="text-gray-600">
                  Click on a signal card to view detailed analysis
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer Info */}
        <div className="mt-8 p-6 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <h4 className="font-semibold mb-2 flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Strategy Overview
              </h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Higher TF (1H): Trend direction filter</li>
                <li>• Lower TF (15M): Entry timing</li>
                <li>• EMA 200/50 for dynamic S/R</li>
                <li>• RSI for momentum confirmation</li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-2 flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                Risk Management
              </h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Max risk: 1-2% per trade</li>
                <li>• Minimum R:R ratio: 1:2</li>
                <li>• Stop-loss at swing points</li>
                <li>• Position sizing calculator included</li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-2 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                Important Notes
              </h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• This is a signal-only bot (no auto-execution)</li>
                <li>• Currently using mock data</li>
                <li>• Ready for real API integration</li>
                <li>• Extendable to Telegram/Web dashboard</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}