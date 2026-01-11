import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { TrendingUp, TrendingDown, Activity } from 'lucide-react';
import { MarketPair } from '../../types/trading';

interface MarketOverviewProps {
  markets: MarketPair[];
}

export function MarketOverview({ markets }: MarketOverviewProps) {
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5" />
          <h3 className="font-semibold text-lg">Market Overview</h3>
        </div>
        <Badge variant="outline" className="animate-pulse">
          Live
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {markets.map((market) => (
          <div
            key={market.symbol}
            className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <div className="flex items-start justify-between mb-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{market.symbol}</span>
                  <Badge variant="outline" className="text-xs">
                    {market.marketType.toUpperCase()}
                  </Badge>
                </div>
                <span className="text-xs text-gray-500">{market.name}</span>
              </div>
              
              {market.change24h >= 0 ? (
                <TrendingUp className="w-4 h-4 text-green-500" />
              ) : (
                <TrendingDown className="w-4 h-4 text-red-500" />
              )}
            </div>

            <div className="flex items-end justify-between">
              <div>
                <div className="text-2xl font-bold font-mono">
                  ${market.lastPrice.toFixed(market.marketType === 'forex' ? 4 : 2)}
                </div>
              </div>
              
              <div className={`text-sm font-semibold ${
                market.change24h >= 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                {market.change24h >= 0 ? '+' : ''}
                {market.change24h.toFixed(2)}%
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg">
        <div className="text-xs text-blue-800 dark:text-blue-200">
          <strong>Data Sources:</strong> Crypto prices from Binance API • Forex prices from MetaTrader 5 API
        </div>
      </div>
    </Card>
  );
}
