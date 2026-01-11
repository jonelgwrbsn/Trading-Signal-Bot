// Signal History Service
// Tracks and analyzes trading signal performance over time

import { TradingSignal } from '../types/trading';

export interface SignalRecord extends TradingSignal {
  timestamp: number;
  id: string;
  outcome?: 'win' | 'loss' | 'breakeven' | 'pending';
  profitLoss?: number;
  maxDrawdown?: number;
  duration?: number; // in hours
}

export interface PerformanceStats {
  totalSignals: number;
  winRate: number;
  totalProfitLoss: number;
  avgWin: number;
  avgLoss: number;
  profitFactor: number;
  maxDrawdown: number;
  sharpeRatio: number;
  avgTradeDuration: number;
}

export class SignalHistoryService {
  private static readonly STORAGE_KEY = 'trading_signal_history';
  private static records: SignalRecord[] = [];

  /**
   * Initialize service and load existing records
   */
  static initialize(): void {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        this.records = JSON.parse(stored);
      }
    } catch (error) {
      console.error('Error loading signal history:', error);
      this.records = [];
    }
  }

  /**
   * Add a new signal to history
   */
  static addSignal(signal: TradingSignal): void {
    const record: SignalRecord = {
      ...signal,
      timestamp: Date.now(),
      id: `${signal.symbol}-${Date.now()}`,
      outcome: 'pending'
    };

    this.records.push(record);
    this.saveToStorage();
  }

  /**
   * Update signal outcome
   */
  static updateOutcome(signalId: string, outcome: SignalRecord['outcome'], profitLoss?: number): void {
    const record = this.records.find(r => r.id === signalId);
    if (record) {
      record.outcome = outcome;
      record.profitLoss = profitLoss;
      
      // Calculate duration
      if (outcome !== 'pending') {
        record.duration = (Date.now() - record.timestamp) / (1000 * 60 * 60); // hours
      }
      
      this.saveToStorage();
    }
  }

  /**
   * Get all records
   */
  static getAllRecords(): SignalRecord[] {
    return [...this.records];
  }

  /**
   * Get records for a specific symbol
   */
  static getRecordsBySymbol(symbol: string): SignalRecord[] {
    return this.records.filter(r => r.symbol === symbol);
  }

  /**
   * Get records within date range
   */
  static getRecordsByDateRange(startDate: Date, endDate: Date): SignalRecord[] {
    const start = startDate.getTime();
    const end = endDate.getTime();
    
    return this.records.filter(r => r.timestamp >= start && r.timestamp <= end);
  }

  /**
   * Get recent records (last N)
   */
  static getRecentRecords(limit: number = 10): SignalRecord[] {
    return this.records
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit);
  }

  /**
   * Calculate performance statistics
   */
  static calculatePerformanceStats(
    records?: SignalRecord[],
    dateRange?: { start: Date; end: Date }
  ): PerformanceStats {
    const targetRecords = records || this.records;
    
    // Filter by date range if provided
    const filteredRecords = dateRange
      ? this.getRecordsByDateRange(dateRange.start, dateRange.end)
      : targetRecords;

    const completedRecords = filteredRecords.filter(r => r.outcome !== 'pending');
    const winningTrades = completedRecords.filter(r => r.outcome === 'win');
    const losingTrades = completedRecords.filter(r => r.outcome === 'loss');

    const totalSignals = filteredRecords.length;
    const winRate = completedRecords.length > 0 ? (winningTrades.length / completedRecords.length) * 100 : 0;
    
    const totalProfitLoss = completedRecords.reduce((sum, r) => sum + (r.profitLoss || 0), 0);
    const avgWin = winningTrades.length > 0 
      ? winningTrades.reduce((sum, r) => sum + (r.profitLoss || 0), 0) / winningTrades.length 
      : 0;
    const avgLoss = losingTrades.length > 0 
      ? losingTrades.reduce((sum, r) => sum + (r.profitLoss || 0), 0) / losingTrades.length 
      : 0;

    const totalWins = winningTrades.reduce((sum, r) => sum + (r.profitLoss || 0), 0);
    const totalLosses = Math.abs(losingTrades.reduce((sum, r) => sum + (r.profitLoss || 0), 0));
    const profitFactor = totalLosses > 0 ? totalWins / totalLosses : totalWins > 0 ? Infinity : 0;

    // Calculate max drawdown
    let maxDrawdown = 0;
    let peak = 0;
    let runningPL = 0;
    
    completedRecords.forEach(record => {
      runningPL += record.profitLoss || 0;
      if (runningPL > peak) {
        peak = runningPL;
      }
      const drawdown = peak - runningPL;
      if (drawdown > maxDrawdown) {
        maxDrawdown = drawdown;
      }
    });

    // Calculate Sharpe ratio (simplified)
    const returns = completedRecords.map(r => r.profitLoss || 0);
    const avgReturn = returns.length > 0 ? returns.reduce((sum, r) => sum + r, 0) / returns.length : 0;
    const variance = returns.length > 0 
      ? returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length 
      : 0;
    const stdDev = Math.sqrt(variance);
    const sharpeRatio = stdDev > 0 ? avgReturn / stdDev : 0;

    const avgTradeDuration = completedRecords.length > 0
      ? completedRecords.reduce((sum, r) => sum + (r.duration || 0), 0) / completedRecords.length
      : 0;

    return {
      totalSignals,
      winRate,
      totalProfitLoss,
      avgWin,
      avgLoss,
      profitFactor,
      maxDrawdown,
      sharpeRatio,
      avgTradeDuration
    };
  }

  /**
   * Get signal type distribution
   */
  static getSignalTypeDistribution(): Record<string, number> {
    const distribution: Record<string, number> = {};
    
    this.records.forEach(record => {
      const key = `${record.signal} ${record.marketType}`;
      distribution[key] = (distribution[key] || 0) + 1;
    });
    
    return distribution;
  }

  /**
   * Get confidence score distribution
   */
  static getConfidenceDistribution(): Record<string, number> {
    const ranges = {
      '0-20%': 0,
      '21-40%': 0,
      '41-60%': 0,
      '61-80%': 0,
      '81-100%': 0
    };

    this.records.forEach(record => {
      const confidence = record.confidenceScore;
      if (confidence <= 20) ranges['0-20%']++;
      else if (confidence <= 40) ranges['21-40%']++;
      else if (confidence <= 60) ranges['41-60%']++;
      else if (confidence <= 80) ranges['61-80%']++;
      else ranges['81-100%']++;
    });

    return ranges;
  }

  /**
   * Export data to CSV
   */
  static exportToCSV(): string {
    const headers = [
      'ID', 'Symbol', 'Signal', 'Confidence', 'Entry Price', 'Stop Loss', 
      'Take Profit', 'Risk/Reward', 'Timestamp', 'Outcome', 'Profit/Loss', 'Duration (hrs)'
    ];

    const rows = this.records.map(record => [
      record.id,
      record.symbol,
      record.signal,
      record.confidenceScore,
      record.entryPrice,
      record.stopLoss,
      record.takeProfit,
      record.riskRewardRatio,
      new Date(record.timestamp).toISOString(),
      record.outcome,
      record.profitLoss || '',
      record.duration || ''
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  /**
   * Clear all history
   */
  static clearHistory(): void {
    this.records = [];
    this.saveToStorage();
  }

  /**
   * Save to localStorage
   */
  private static saveToStorage(): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.records));
    } catch (error) {
      console.error('Error saving signal history:', error);
    }
  }
}
