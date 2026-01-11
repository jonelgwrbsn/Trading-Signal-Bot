import { useState } from 'react';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Calculator, DollarSign, AlertCircle } from 'lucide-react';
import { TradingSignal } from '../../types/trading';
import { StrategyService } from '../../services/strategyService';

interface RiskCalculatorProps {
  signal: TradingSignal;
}

export function RiskCalculator({ signal }: RiskCalculatorProps) {
  const [accountBalance, setAccountBalance] = useState(10000);
  const [riskPercentage, setRiskPercentage] = useState(1);

  if (signal.signal === 'HOLD') {
    return null;
  }

  const { positionSize, dollarRisk } = StrategyService.calculatePositionSize(
    accountBalance,
    riskPercentage,
    signal.entryPrice,
    signal.stopLoss
  );

  const potentialProfit = Math.abs(signal.takeProfit - signal.entryPrice) * positionSize;
  const profitPercentage = (potentialProfit / accountBalance) * 100;

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <Calculator className="w-5 h-5" />
        <h3 className="font-semibold text-lg">Risk Calculator</h3>
      </div>

      {/* Input Fields */}
      <div className="space-y-4 mb-6">
        <div>
          <Label htmlFor="balance">Account Balance ($)</Label>
          <Input
            id="balance"
            type="number"
            value={accountBalance}
            onChange={(e) => setAccountBalance(Number(e.target.value))}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="risk">Risk Per Trade (%)</Label>
          <div className="flex items-center gap-2 mt-1">
            <Input
              id="risk"
              type="number"
              min="0.5"
              max="2"
              step="0.1"
              value={riskPercentage}
              onChange={(e) => setRiskPercentage(Number(e.target.value))}
            />
            {riskPercentage > 2 && (
              <Badge variant="destructive" className="flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                High Risk!
              </Badge>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Recommended: 1-2% per trade
          </p>
        </div>
      </div>

      {/* Calculated Results */}
      <div className="space-y-3 bg-gray-50 dark:bg-gray-900 p-4 rounded-lg">
        <div className="flex justify-between items-center">
          <span className="text-gray-600">Position Size:</span>
          <span className="font-mono font-semibold">
            {positionSize.toFixed(signal.marketType === 'forex' ? 0 : 4)} units
          </span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-gray-600">Dollar Risk:</span>
          <span className="font-mono font-semibold text-red-600">
            ${dollarRisk.toFixed(2)}
          </span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-gray-600">Potential Profit:</span>
          <span className="font-mono font-semibold text-green-600">
            ${potentialProfit.toFixed(2)}
          </span>
        </div>

        <div className="flex justify-between items-center pt-3 border-t border-gray-200 dark:border-gray-700">
          <span className="text-gray-600">Account Impact:</span>
          <div className="text-right">
            <div className="text-sm">
              <span className="text-red-600">Risk: {riskPercentage.toFixed(1)}%</span>
              <span className="mx-2">|</span>
              <span className="text-green-600">Reward: {profitPercentage.toFixed(1)}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Risk Warning */}
      <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
        <div className="flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
          <div className="text-xs text-yellow-800 dark:text-yellow-200">
            <strong>Risk Disclosure:</strong> This calculator is for educational purposes. 
            Always verify calculations and consult with a financial advisor before trading.
          </div>
        </div>
      </div>
    </Card>
  );
}
