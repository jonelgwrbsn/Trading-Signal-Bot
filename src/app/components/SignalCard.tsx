import { TradingSignal } from '../../types/trading';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { TrendingUp, TrendingDown, Minus, Target, ShieldAlert, DollarSign } from 'lucide-react';

interface SignalCardProps {
  signal: TradingSignal;
  onClick?: () => void;
}

export function SignalCard({ signal, onClick }: SignalCardProps) {
  const getSignalColor = () => {
    switch (signal.signal) {
      case 'BUY': return 'bg-green-500/10 text-green-600 border-green-500/20';
      case 'SELL': return 'bg-red-500/10 text-red-600 border-red-500/20';
      default: return 'bg-gray-500/10 text-gray-600 border-gray-500/20';
    }
  };

  const getSignalIcon = () => {
    switch (signal.signal) {
      case 'BUY': return <TrendingUp className="w-4 h-4" />;
      case 'SELL': return <TrendingDown className="w-4 h-4" />;
      default: return <Minus className="w-4 h-4" />;
    }
  };

  const getTrendIcon = () => {
    switch (signal.trendDirection) {
      case 'BULLISH': return <TrendingUp className="w-3 h-3" />;
      case 'BEARISH': return <TrendingDown className="w-3 h-3" />;
      default: return <Minus className="w-3 h-3" />;
    }
  };

  const formatPrice = (price: number) => {
    if (signal.marketType === 'forex') {
      return price.toFixed(5);
    }
    return price.toFixed(2);
  };

  const getConfidenceColor = () => {
    if (signal.confidenceScore >= 80) return 'text-green-600';
    if (signal.confidenceScore >= 60) return 'text-yellow-600';
    return 'text-gray-600';
  };

  return (
    <Card
      className={`p-4 hover:shadow-lg transition-all cursor-pointer border-l-4 ${
        signal.signal === 'BUY' ? 'border-l-green-500' :
        signal.signal === 'SELL' ? 'border-l-red-500' :
        'border-l-gray-400'
      }`}
      onClick={onClick}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-lg">{signal.symbol}</h3>
            <Badge variant="outline" className="text-xs">
              {signal.marketType.toUpperCase()}
            </Badge>
          </div>
          <div className="flex items-center gap-1 mt-1 text-xs text-gray-500">
            {getTrendIcon()}
            <span>{signal.trendDirection}</span>
            <span className="mx-1">•</span>
            <span>{signal.trendTimeframe} / {signal.entryTimeframe}</span>
          </div>
        </div>
        
        <Badge className={`${getSignalColor()} flex items-center gap-1 px-3 py-1`}>
          {getSignalIcon()}
          <span className="font-bold">{signal.signal}</span>
        </Badge>
      </div>

      {/* Signal Details */}
      {signal.signal !== 'HOLD' && (
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div className="bg-blue-50 dark:bg-blue-950/20 p-2 rounded">
            <div className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400 mb-1">
              <DollarSign className="w-3 h-3" />
              <span>Entry</span>
            </div>
            <div className="font-semibold">${formatPrice(signal.entryPrice)}</div>
          </div>

          <div className="bg-red-50 dark:bg-red-950/20 p-2 rounded">
            <div className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400 mb-1">
              <ShieldAlert className="w-3 h-3" />
              <span>Stop Loss</span>
            </div>
            <div className="font-semibold text-red-600">${formatPrice(signal.stopLoss)}</div>
          </div>

          <div className="bg-green-50 dark:bg-green-950/20 p-2 rounded">
            <div className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400 mb-1">
              <Target className="w-3 h-3" />
              <span>Take Profit</span>
            </div>
            <div className="font-semibold text-green-600">${formatPrice(signal.takeProfit)}</div>
          </div>

          <div className="bg-purple-50 dark:bg-purple-950/20 p-2 rounded">
            <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">R:R Ratio</div>
            <div className="font-semibold text-purple-600">
              1:{signal.riskRewardRatio.toFixed(2)}
            </div>
          </div>
        </div>
      )}

      {/* Confidence Score */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-600">Confidence</span>
        <div className="flex items-center gap-2">
          <div className="w-24 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all ${
                signal.confidenceScore >= 80 ? 'bg-green-500' :
                signal.confidenceScore >= 60 ? 'bg-yellow-500' :
                'bg-gray-400'
              }`}
              style={{ width: `${signal.confidenceScore}%` }}
            />
          </div>
          <span className={`text-sm font-semibold ${getConfidenceColor()}`}>
            {signal.confidenceScore}%
          </span>
        </div>
      </div>
    </Card>
  );
}
