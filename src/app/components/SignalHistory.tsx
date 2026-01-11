// Signal History Component
// Displays historical signal performance

import { useState, useEffect } from 'react';
import { SignalHistoryService, SignalRecord, PerformanceStats } from '../../services/signalHistoryService';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { TrendingUp, TrendingDown, Minus, Download, Trash2, BarChart3 } from 'lucide-react';

export function SignalHistory() {
  const [records, setRecords] = useState<SignalRecord[]>([]);
  const [stats, setStats] = useState<PerformanceStats | null>(null);
  const [showStats, setShowStats] = useState(false);

  useEffect(() => {
    const loadData = () => {
      const allRecords = SignalHistoryService.getAllRecords();
      setRecords(allRecords.slice(0, 20)); // Show last 20 records
      setStats(SignalHistoryService.calculatePerformanceStats());
    };

    loadData();
    
    // Update every 30 seconds
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleExport = () => {
    const csv = SignalHistoryService.exportToCSV();
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `signal-history-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClearHistory = () => {
    if (confirm('Are you sure you want to clear all signal history?')) {
      SignalHistoryService.clearHistory();
      setRecords([]);
      setStats(null);
    }
  };

  const getOutcomeIcon = (outcome: SignalRecord['outcome']) => {
    switch (outcome) {
      case 'win':
        return <TrendingUp className="w-4 h-4 text-green-500" />;
      case 'loss':
        return <TrendingDown className="w-4 h-4 text-red-500" />;
      case 'breakeven':
        return <Minus className="w-4 h-4 text-yellow-500" />;
      default:
        return <div className="w-4 h-4 bg-gray-300 rounded-full" />;
    }
  };

  const getOutcomeColor = (outcome: SignalRecord['outcome']) => {
    switch (outcome) {
      case 'win':
        return 'bg-green-50 text-green-700 border-green-200';
      case 'loss':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'breakeven':
        return 'bg-yellow-50 text-yellow-700 border-yellow-200';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  if (!showStats) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Signal History
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="w-4 h-4 mr-1" />
                Export
              </Button>
              <Button variant="outline" size="sm" onClick={() => setShowStats(true)}>
                <BarChart3 className="w-4 h-4 mr-1" />
                Stats
              </Button>
              <Button variant="destructive" size="sm" onClick={handleClearHistory}>
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {records.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <BarChart3 className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No signal history yet</p>
                <p className="text-sm">Signals will appear here as they're generated</p>
              </div>
            ) : (
              records.map((record) => (
                <div
                  key={record.id}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50"
                >
                  <div className="flex items-center gap-3">
                    {getOutcomeIcon(record.outcome)}
                    <div>
                      <div className="font-medium">{record.symbol}</div>
                      <div className="text-sm text-gray-500">
                        {new Date(record.timestamp).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={
                      record.signal === 'BUY' 
                        ? 'bg-green-50 text-green-700 border-green-200'
                        : record.signal === 'SELL'
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : 'bg-gray-50 text-gray-700 border-gray-200'
                    }>
                      {record.signal}
                    </Badge>
                    
                    <Badge variant="outline" className={getOutcomeColor(record.outcome)}>
                      {record.outcome}
                    </Badge>
                    
                    {record.profitLoss !== undefined && (
                      <span className={`text-sm font-medium ${
                        record.profitLoss >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {record.profitLoss >= 0 ? '+' : ''}{record.profitLoss.toFixed(2)}%
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            Performance Statistics
          </CardTitle>
          <Button variant="outline" size="sm" onClick={() => setShowStats(false)}>
            Back to History
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {stats ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{stats.totalSignals}</div>
              <div className="text-sm text-gray-600">Total Signals</div>
            </div>
            
            <div className="text-center p-4 border rounded-lg">
              <div className={`text-2xl font-bold ${
                stats.winRate >= 50 ? 'text-green-600' : 'text-red-600'
              }`}>
                {stats.winRate.toFixed(1)}%
              </div>
              <div className="text-sm text-gray-600">Win Rate</div>
            </div>
            
            <div className="text-center p-4 border rounded-lg">
              <div className={`text-2xl font-bold ${
                stats.totalProfitLoss >= 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                {stats.totalProfitLoss >= 0 ? '+' : ''}{stats.totalProfitLoss.toFixed(2)}%
              </div>
              <div className="text-sm text-gray-600">Total P&L</div>
            </div>
            
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-purple-600">
                {stats.profitFactor.toFixed(2)}
              </div>
              <div className="text-sm text-gray-600">Profit Factor</div>
            </div>
            
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-orange-600">
                {stats.maxDrawdown.toFixed(2)}%
              </div>
              <div className="text-sm text-gray-600">Max Drawdown</div>
            </div>
            
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-indigo-600">
                {stats.sharpeRatio.toFixed(2)}
              </div>
              <div className="text-sm text-gray-600">Sharpe Ratio</div>
            </div>
            
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                +{stats.avgWin.toFixed(2)}%
              </div>
              <div className="text-sm text-gray-600">Avg Win</div>
            </div>
            
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-red-600">
                {stats.avgLoss.toFixed(2)}%
              </div>
              <div className="text-sm text-gray-600">Avg Loss</div>
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <p>No statistics available yet</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
