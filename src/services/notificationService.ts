// Notification Service
// Handles browser notifications for trading signals

import { TradingSignal } from '../types/trading';

export class NotificationService {
  private static isSupported = 'Notification' in window;
  private static permission: NotificationPermission = 'default';

  /**
   * Initialize notification service
   */
  static async initialize(): Promise<boolean> {
    if (!this.isSupported) {
      console.warn('Notifications not supported in this browser');
      return false;
    }

    if (this.permission === 'granted') {
      return true;
    }

    if (this.permission === 'denied') {
      console.warn('Notifications denied by user');
      return false;
    }

    try {
      this.permission = await Notification.requestPermission();
      return this.permission === 'granted';
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  }

  /**
   * Show trading signal notification
   */
  static showSignalNotification(signal: TradingSignal): void {
    if (this.permission !== 'granted') {
      return;
    }

    // Only notify for high-confidence signals (>= 70%)
    if (signal.confidenceScore < 70) {
      return;
    }

    // Only notify for BUY/SELL signals (not HOLD)
    if (signal.signal === 'HOLD') {
      return;
    }

    const title = `${signal.signal} Signal: ${signal.symbol}`;
    const body = `Confidence: ${signal.confidenceScore}%\nEntry: $${signal.entryPrice.toFixed(2)}\nR:R 1:${signal.riskRewardRatio.toFixed(2)}`;
    const icon = '/favicon.ico';

    const notification = new Notification(title, {
      body,
      icon,
      badge: icon,
      tag: `signal-${signal.symbol}`, // Prevent duplicates
      requireInteraction: true,
      silent: false
    });

    // Handle click to focus the window
    notification.onclick = () => {
      window.focus();
      notification.close();
    };

    // Auto-close after 10 seconds
    setTimeout(() => {
      notification.close();
    }, 10000);

    console.log(`🔔 Notification sent: ${title}`);
  }

  /**
   * Show price alert notification
   */
  static showPriceAlert(symbol: string, currentPrice: number, targetPrice: number, type: 'above' | 'below'): void {
    if (this.permission !== 'granted') {
      return;
    }

    const title = `Price Alert: ${symbol}`;
    const body = `Current: $${currentPrice.toFixed(2)}\nTarget: $${targetPrice.toFixed(2)} (${type})`;
    const icon = '/favicon.ico';

    const notification = new Notification(title, {
      body,
      icon,
      badge: icon,
      tag: `price-${symbol}`,
      requireInteraction: false
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
    };

    setTimeout(() => {
      notification.close();
    }, 5000);
  }

  /**
   * Show connection status notification
   */
  static showConnectionNotification(status: 'connected' | 'disconnected', symbols: string[]): void {
    if (this.permission !== 'granted') {
      return;
    }

    const title = status === 'connected' ? '🟢 Live Prices Connected' : '🔴 Live Prices Disconnected';
    const body = `${symbols.length} symbols: ${symbols.join(', ')}`;
    const icon = '/favicon.ico';

    const notification = new Notification(title, {
      body,
      icon,
      badge: icon,
      tag: 'connection-status',
      requireInteraction: false,
      silent: status === 'connected'
    });

    setTimeout(() => {
      notification.close();
    }, 3000);
  }

  /**
   * Show error notification
   */
  static showErrorNotification(error: string, context: string): void {
    if (this.permission !== 'granted') {
      return;
    }

    const title = `❌ Error: ${context}`;
    const body = error;
    const icon = '/favicon.ico';

    const notification = new Notification(title, {
      body,
      icon,
      badge: icon,
      tag: 'error',
      requireInteraction: false
    });

    setTimeout(() => {
      notification.close();
    }, 5000);
  }

  /**
   * Check if notifications are enabled
   */
  static isEnabled(): boolean {
    return this.isSupported && this.permission === 'granted';
  }

  /**
   * Get current permission status
   */
  static getPermission(): NotificationPermission {
    return this.permission;
  }

  /**
   * Test notification
   */
  static showTestNotification(): void {
    if (!this.isEnabled()) {
      console.warn('Notifications not enabled');
      return;
    }

    const notification = new Notification('🧪 Test Notification', {
      body: 'Notifications are working correctly!',
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      tag: 'test',
      requireInteraction: false
    });

    setTimeout(() => {
      notification.close();
    }, 3000);
  }
}
