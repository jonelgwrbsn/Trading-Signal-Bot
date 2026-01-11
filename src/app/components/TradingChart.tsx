import { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Candle } from '../../types/trading';
import { Card } from './ui/card';
import { Badge } from './ui/badge';

interface TradingChartProps {
  candles: Candle[];
  symbol: string;
  timeframe: string;
  ema50?: number;
  ema200?: number;
  entryPrice?: number;
  stopLoss?: number;
  takeProfit?: number;
}

export function TradingChart({
  candles,
  symbol,
  timeframe,
  ema50,
  ema200,
  entryPrice,
  stopLoss,
  takeProfit
}: TradingChartProps) {
  const chartData = useMemo(() => {
    // Show last 50 candles for better visualization
    const recent = candles.slice(-50);
    
    return recent.map((candle) => ({
      time: new Date(candle.timestamp).toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit' 
      }),
      price: candle.close,
      high: candle.high,
      low: candle.low,
      volume: candle.volume
    }));
  }, [candles]);

  const priceFormatter = (value: number) => {
    if (symbol.includes('USD') && !symbol.includes('USDT')) {
      return value.toFixed(5);
    }
    return value.toFixed(2);
  };

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-lg">{symbol}</h3>
          <p className="text-sm text-gray-600">Price Chart - {timeframe}</p>
        </div>
        <Badge variant="outline">{timeframe}</Badge>
      </div>

      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
          <XAxis 
            dataKey="time" 
            tick={{ fontSize: 12 }}
            interval="preserveStartEnd"
          />
          <YAxis 
            domain={['auto', 'auto']}
            tick={{ fontSize: 12 }}
            tickFormatter={priceFormatter}
          />
          <Tooltip 
            formatter={(value: number) => priceFormatter(value)}
            contentStyle={{
              backgroundColor: 'rgba(255, 255, 255, 0.95)',
              border: '1px solid #ccc',
              borderRadius: '4px'
            }}
          />
          <Legend />
          
          {/* Price Line */}
          <Line 
            type="monotone" 
            dataKey="price" 
            stroke="#3b82f6" 
            strokeWidth={2}
            dot={false}
            name="Price"
          />

          {/* EMA Lines */}
          {ema50 && (
            <ReferenceLine 
              y={ema50} 
              stroke="#f59e0b" 
              strokeDasharray="3 3"
              label={{ value: 'EMA 50', position: 'right', fill: '#f59e0b', fontSize: 11 }}
            />
          )}
          {ema200 && (
            <ReferenceLine 
              y={ema200} 
              stroke="#8b5cf6" 
              strokeDasharray="3 3"
              label={{ value: 'EMA 200', position: 'right', fill: '#8b5cf6', fontSize: 11 }}
            />
          )}

          {/* Trade Levels */}
          {entryPrice && (
            <ReferenceLine 
              y={entryPrice} 
              stroke="#3b82f6" 
              strokeWidth={2}
              label={{ value: 'Entry', position: 'right', fill: '#3b82f6', fontSize: 11 }}
            />
          )}
          {stopLoss && (
            <ReferenceLine 
              y={stopLoss} 
              stroke="#ef4444" 
              strokeWidth={2}
              strokeDasharray="5 5"
              label={{ value: 'Stop Loss', position: 'right', fill: '#ef4444', fontSize: 11 }}
            />
          )}
          {takeProfit && (
            <ReferenceLine 
              y={takeProfit} 
              stroke="#22c55e" 
              strokeWidth={2}
              strokeDasharray="5 5"
              label={{ value: 'Take Profit', position: 'right', fill: '#22c55e', fontSize: 11 }}
            />
          )}
        </LineChart>
      </ResponsiveContainer>

      {/* Chart Legend */}
      <div className="flex flex-wrap gap-4 mt-4 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-4 h-0.5 bg-blue-500"></div>
          <span>Price</span>
        </div>
        {ema50 && (
          <div className="flex items-center gap-2">
            <div className="w-4 h-0.5 bg-orange-500 border-dashed"></div>
            <span>EMA 50</span>
          </div>
        )}
        {ema200 && (
          <div className="flex items-center gap-2">
            <div className="w-4 h-0.5 bg-purple-500 border-dashed"></div>
            <span>EMA 200</span>
          </div>
        )}
        {entryPrice && (
          <div className="flex items-center gap-2">
            <div className="w-4 h-0.5 bg-blue-600"></div>
            <span>Entry</span>
          </div>
        )}
        {stopLoss && (
          <div className="flex items-center gap-2">
            <div className="w-4 h-0.5 bg-red-500 border-dashed"></div>
            <span>Stop Loss</span>
          </div>
        )}
        {takeProfit && (
          <div className="flex items-center gap-2">
            <div className="w-4 h-0.5 bg-green-500 border-dashed"></div>
            <span>Take Profit</span>
          </div>
        )}
      </div>
    </Card>
  );
}
