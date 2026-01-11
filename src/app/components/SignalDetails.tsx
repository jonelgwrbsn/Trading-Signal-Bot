import { TradingSignal } from '../../types/trading';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { Activity, BarChart3, TrendingUp, CheckCircle2, Circle } from 'lucide-react';

interface SignalDetailsProps {
  signal: TradingSignal;
}

export function SignalDetails({ signal }: SignalDetailsProps) {
  const formatPrice = (price: number) => {
    if (signal.marketType === 'forex') {
      return price.toFixed(5);
    }
    return price.toFixed(2);
  };

  return (
    <Card className="p-6">
      {/* Header */}
      <div className="mb-4">
        <h2 className="text-2xl font-bold mb-2">{signal.symbol} Analysis</h2>
        <p className="text-gray-600 text-sm">
          {new Date(signal.timestamp).toLocaleString()}
        </p>
      </div>

      <Separator className="my-4" />

      {/* Indicators Section */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Activity className="w-4 h-4" />
          <h3 className="font-semibold">Technical Indicators</h3>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* Higher Timeframe */}
          <div>
            <Badge variant="outline" className="mb-2">1H Timeframe</Badge>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">EMA 200:</span>
                <span className="font-mono">${formatPrice(signal.indicators.higher.ema200)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">EMA 50:</span>
                <span className="font-mono">${formatPrice(signal.indicators.higher.ema50)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">RSI:</span>
                <span className="font-mono">{signal.indicators.higher.rsi.toFixed(1)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Volume:</span>
                <span className={`font-mono ${
                  signal.indicators.higher.volumeChange > 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {signal.indicators.higher.volumeChange > 0 ? '+' : ''}
                  {signal.indicators.higher.volumeChange.toFixed(1)}%
                </span>
              </div>
            </div>
          </div>

          {/* Lower Timeframe */}
          <div>
            <Badge variant="outline" className="mb-2">15M Timeframe</Badge>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">EMA 200:</span>
                <span className="font-mono">${formatPrice(signal.indicators.lower.ema200)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">EMA 50:</span>
                <span className="font-mono">${formatPrice(signal.indicators.lower.ema50)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">RSI:</span>
                <span className="font-mono">{signal.indicators.lower.rsi.toFixed(1)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Volume:</span>
                <span className={`font-mono ${
                  signal.indicators.lower.volumeChange > 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {signal.indicators.lower.volumeChange > 0 ? '+' : ''}
                  {signal.indicators.lower.volumeChange.toFixed(1)}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Separator className="my-4" />

      {/* Strategy Reasoning */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-3">
          <BarChart3 className="w-4 h-4" />
          <h3 className="font-semibold">Strategy Analysis</h3>
        </div>

        <div className="space-y-2">
          {signal.reasoning.map((reason, index) => (
            <div key={index} className="flex items-start gap-2 text-sm">
              {reason.startsWith('✓') ? (
                <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
              ) : (
                <Circle className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
              )}
              <span className={
                reason.startsWith('✓') ? 'text-green-700 dark:text-green-400' :
                reason.startsWith('!') ? 'text-orange-600 dark:text-orange-400' :
                'text-gray-600'
              }>
                {reason.replace(/^[✓○!]\s*/, '')}
              </span>
            </div>
          ))}
        </div>
      </div>

      <Separator className="my-4" />

      {/* Trade Setup */}
      {signal.signal !== 'HOLD' && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4" />
            <h3 className="font-semibold">Trade Setup</h3>
          </div>

          <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Direction:</span>
              <Badge className={
                signal.signal === 'BUY' ? 'bg-green-500' : 'bg-red-500'
              }>
                {signal.signal}
              </Badge>
            </div>
            
            <div className="flex justify-between">
              <span className="text-gray-600">Entry Price:</span>
              <span className="font-mono font-semibold">${formatPrice(signal.entryPrice)}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-600">Stop Loss:</span>
              <span className="font-mono font-semibold text-red-600">
                ${formatPrice(signal.stopLoss)}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-600">Take Profit:</span>
              <span className="font-mono font-semibold text-green-600">
                ${formatPrice(signal.takeProfit)}
              </span>
            </div>

            <Separator />

            <div className="flex justify-between">
              <span className="text-gray-600">Risk Amount:</span>
              <span className="font-mono text-red-600">
                ${Math.abs(signal.entryPrice - signal.stopLoss).toFixed(2)}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-600">Reward Amount:</span>
              <span className="font-mono text-green-600">
                ${Math.abs(signal.takeProfit - signal.entryPrice).toFixed(2)}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-gray-600">Risk:Reward Ratio:</span>
              <Badge variant="outline" className="font-mono">
                1:{signal.riskRewardRatio.toFixed(2)}
              </Badge>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
