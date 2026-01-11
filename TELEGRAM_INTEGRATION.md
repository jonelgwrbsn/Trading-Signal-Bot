# Telegram Bot Integration Guide

Complete guide to extend your Trading Signal Bot to send alerts via Telegram.

## Table of Contents

1. [Setup Telegram Bot](#setup-telegram-bot)
2. [Node.js Implementation](#nodejs-implementation)
3. [Python Implementation](#python-implementation)
4. [Cloud Functions (Serverless)](#cloud-functions-serverless)
5. [Message Formatting](#message-formatting)
6. [User Management](#user-management)
7. [Advanced Features](#advanced-features)

---

## Setup Telegram Bot

### Step 1: Create Bot with BotFather

1. **Open Telegram and search for** `@BotFather`

2. **Create new bot**
```
/newbot
```

3. **Follow prompts**
```
BotFather: Alright, a new bot. How are we going to call it?
You: My Trading Signal Bot

BotFather: Good. Now let's choose a username for your bot.
You: my_trading_signals_bot

BotFather: Done! Congratulations on your new bot.
```

4. **Save your Bot Token**
```
Use this token to access the HTTP API:
1234567890:ABCdefGHIjklMNOpqrsTUVwxyz
```

⚠️ **Keep this token secret!**

### Step 2: Get Your Chat ID

1. **Message your bot** (click the link from BotFather)

2. **Visit this URL in browser:**
```
https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getUpdates
```

3. **Find your chat ID** in the response:
```json
{
  "result": [{
    "message": {
      "chat": {
        "id": 123456789  // This is your chat ID
      }
    }
  }]
}
```

---

## Node.js Implementation

### Option 1: Simple HTTP API (No Dependencies)

**Install fetch (if using Node < 18):**
```bash
npm install node-fetch
```

**Create `/src/services/telegramService.ts`:**

```typescript
import { TradingSignal } from '../types/trading';

export class TelegramService {
  private static BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
  private static API_URL = `https://api.telegram.org/bot${this.BOT_TOKEN}`;

  /**
   * Send a trading signal to Telegram
   */
  static async sendSignal(chatId: string, signal: TradingSignal): Promise<void> {
    if (!this.BOT_TOKEN) {
      console.warn('Telegram bot token not configured');
      return;
    }

    const message = this.formatSignalMessage(signal);
    
    try {
      const response = await fetch(`${this.API_URL}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          parse_mode: 'Markdown',
          disable_web_page_preview: true
        })
      });

      if (!response.ok) {
        throw new Error(`Telegram API error: ${response.statusText}`);
      }

      console.log(`Signal sent to Telegram chat ${chatId}`);
    } catch (error) {
      console.error('Failed to send Telegram message:', error);
    }
  }

  /**
   * Format trading signal as Telegram message
   */
  private static formatSignalMessage(signal: TradingSignal): string {
    const emoji = signal.signal === 'BUY' ? '🟢' : signal.signal === 'SELL' ? '🔴' : '⚪';
    const trendEmoji = signal.trendDirection === 'BULLISH' ? '📈' : signal.trendDirection === 'BEARISH' ? '📉' : '➡️';

    let message = `
${emoji} *${signal.signal} SIGNAL* ${emoji}

📊 *${signal.symbol}*
${signal.marketType.toUpperCase()} • ${signal.trendTimeframe}/${signal.entryTimeframe}

${trendEmoji} *Trend:* ${signal.trendDirection}
🎯 *Confidence:* ${signal.confidenceScore}%
`;

    if (signal.signal !== 'HOLD') {
      const formatPrice = (price: number) => {
        return signal.marketType === 'forex' ? price.toFixed(5) : price.toFixed(2);
      };

      message += `
💰 *Entry:* $${formatPrice(signal.entryPrice)}
🛑 *Stop Loss:* $${formatPrice(signal.stopLoss)}
🎯 *Take Profit:* $${formatPrice(signal.takeProfit)}
📊 *R:R Ratio:* 1:${signal.riskRewardRatio.toFixed(2)}

*Analysis:*
${signal.reasoning.map(r => '• ' + r.replace(/^[✓○!]\s*/, '')).join('\n')}
`;
    }

    message += `\n⏰ ${new Date(signal.timestamp).toLocaleString()}`;
    
    return message.trim();
  }

  /**
   * Send plain text message
   */
  static async sendMessage(chatId: string, text: string): Promise<void> {
    try {
      await fetch(`${this.API_URL}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: text,
          parse_mode: 'Markdown'
        })
      });
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  }

  /**
   * Send multiple signals at once
   */
  static async sendBulkSignals(chatId: string, signals: TradingSignal[]): Promise<void> {
    const activeSignals = signals.filter(s => s.signal !== 'HOLD');
    
    if (activeSignals.length === 0) {
      await this.sendMessage(chatId, '⚪ No active signals at this time.');
      return;
    }

    for (const signal of activeSignals) {
      await this.sendSignal(chatId, signal);
      // Add delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
}
```

### Option 2: Using node-telegram-bot-api

**Install library:**
```bash
npm install node-telegram-bot-api
npm install --save-dev @types/node-telegram-bot-api
```

**Create `/src/services/telegramBot.ts`:**

```typescript
import TelegramBot from 'node-telegram-bot-api';
import { TradingSignal } from '../types/trading';

export class TelegramBotService {
  private bot: TelegramBot;
  private subscribers: Set<number> = new Set();

  constructor(token: string) {
    this.bot = new TelegramBot(token, { polling: true });
    this.setupCommands();
  }

  /**
   * Setup bot commands
   */
  private setupCommands() {
    // /start command
    this.bot.onText(/\/start/, (msg) => {
      const chatId = msg.chat.id;
      this.subscribers.add(chatId);
      
      this.bot.sendMessage(chatId, `
🤖 *Welcome to Trading Signal Bot!*

You will now receive trading signals for:
• BTC/USDT & ETH/USDT (Crypto)
• EUR/USD & GBP/USD (Forex)

*Commands:*
/signals - Get current signals
/stop - Stop receiving signals
/help - Show this message
      `, { parse_mode: 'Markdown' });
    });

    // /stop command
    this.bot.onText(/\/stop/, (msg) => {
      const chatId = msg.chat.id;
      this.subscribers.delete(chatId);
      
      this.bot.sendMessage(chatId, '👋 You will no longer receive signals.');
    });

    // /signals command
    this.bot.onText(/\/signals/, async (msg) => {
      const chatId = msg.chat.id;
      // Fetch and send current signals
      // You'll need to implement this based on your data service
      this.bot.sendMessage(chatId, '📊 Fetching current signals...');
    });

    // /help command
    this.bot.onText(/\/help/, (msg) => {
      const chatId = msg.chat.id;
      
      this.bot.sendMessage(chatId, `
*Available Commands:*

/start - Subscribe to signals
/signals - Get latest signals
/stop - Unsubscribe from signals
/help - Show this help message

*Features:*
• Multi-timeframe analysis (1H/15M)
• EMA 200/50 + RSI strategy
• Risk management included
• Real-time signal updates
      `, { parse_mode: 'Markdown' });
    });
  }

  /**
   * Send signal to all subscribers
   */
  async broadcastSignal(signal: TradingSignal) {
    if (signal.signal === 'HOLD') return;

    const message = this.formatSignal(signal);

    for (const chatId of this.subscribers) {
      try {
        await this.bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
        await new Promise(resolve => setTimeout(resolve, 100)); // Rate limiting
      } catch (error) {
        console.error(`Failed to send to ${chatId}:`, error);
      }
    }
  }

  /**
   * Send signal with inline keyboard
   */
  async sendSignalWithActions(chatId: number, signal: TradingSignal) {
    const message = this.formatSignal(signal);

    await this.bot.sendMessage(chatId, message, {
      parse_mode: 'Markdown',
      reply_markup: {
        inline_keyboard: [
          [
            { text: '📊 View Chart', callback_data: `chart_${signal.symbol}` },
            { text: '💰 Calculate Position', callback_data: `calc_${signal.symbol}` }
          ],
          [
            { text: '✅ Confirm Entry', callback_data: `confirm_${signal.symbol}` },
            { text: '❌ Dismiss', callback_data: `dismiss_${signal.symbol}` }
          ]
        ]
      }
    });
  }

  /**
   * Format signal message
   */
  private formatSignal(signal: TradingSignal): string {
    // Same formatting as previous example
    const emoji = signal.signal === 'BUY' ? '🟢' : '🔴';
    
    return `
${emoji} *${signal.signal} SIGNAL*

📊 *${signal.symbol}*
🎯 Confidence: ${signal.confidenceScore}%

💰 Entry: $${signal.entryPrice.toFixed(2)}
🛑 Stop Loss: $${signal.stopLoss.toFixed(2)}
🎯 Take Profit: $${signal.takeProfit.toFixed(2)}
📊 R:R: 1:${signal.riskRewardRatio.toFixed(2)}

⏰ ${new Date().toLocaleString()}
    `.trim();
  }

  /**
   * Get subscriber count
   */
  getSubscriberCount(): number {
    return this.subscribers.size;
  }
}

// Usage
const bot = new TelegramBotService(process.env.TELEGRAM_BOT_TOKEN!);
```

---

## Python Implementation

Perfect if you're already using Python for MT5 bridge.

**Install library:**
```bash
pip install python-telegram-bot
```

**Create `telegram_bot.py`:**

```python
import os
import asyncio
from telegram import Update
from telegram.ext import Application, CommandHandler, ContextTypes
import json
from datetime import datetime

class TradingSignalBot:
    def __init__(self, token: str):
        self.token = token
        self.subscribers = set()
        self.app = Application.builder().token(token).build()
        
        # Register handlers
        self.app.add_handler(CommandHandler("start", self.start_command))
        self.app.add_handler(CommandHandler("stop", self.stop_command))
        self.app.add_handler(CommandHandler("signals", self.signals_command))
        self.app.add_handler(CommandHandler("help", self.help_command))
    
    async def start_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /start command"""
        chat_id = update.effective_chat.id
        self.subscribers.add(chat_id)
        
        await update.message.reply_text(
            "🤖 *Welcome to Trading Signal Bot!*\n\n"
            "You will receive trading signals for:\n"
            "• BTC/USDT & ETH/USDT (Crypto)\n"
            "• EUR/USD & GBP/USD (Forex)\n\n"
            "*Commands:*\n"
            "/signals - Get current signals\n"
            "/stop - Stop receiving signals\n"
            "/help - Show help",
            parse_mode='Markdown'
        )
    
    async def stop_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /stop command"""
        chat_id = update.effective_chat.id
        if chat_id in self.subscribers:
            self.subscribers.remove(chat_id)
        
        await update.message.reply_text("👋 Unsubscribed from signals")
    
    async def signals_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /signals command"""
        # Fetch current signals from your API
        await update.message.reply_text("📊 Fetching latest signals...")
        # Implementation depends on your data source
    
    async def help_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /help command"""
        await update.message.reply_text(
            "*Available Commands:*\n\n"
            "/start - Subscribe to signals\n"
            "/signals - Get latest signals\n"
            "/stop - Unsubscribe\n"
            "/help - Show this message\n\n"
            "*Strategy:*\n"
            "• Multi-timeframe (1H/15M)\n"
            "• EMA 200/50 + RSI\n"
            "• Risk:Reward min 1:2",
            parse_mode='Markdown'
        )
    
    async def send_signal(self, chat_id: int, signal: dict):
        """Send trading signal to a chat"""
        message = self.format_signal(signal)
        
        try:
            await self.app.bot.send_message(
                chat_id=chat_id,
                text=message,
                parse_mode='Markdown'
            )
        except Exception as e:
            print(f"Error sending to {chat_id}: {e}")
    
    async def broadcast_signal(self, signal: dict):
        """Send signal to all subscribers"""
        if signal['signal'] == 'HOLD':
            return
        
        for chat_id in self.subscribers:
            await self.send_signal(chat_id, signal)
            await asyncio.sleep(0.1)  # Rate limiting
    
    def format_signal(self, signal: dict) -> str:
        """Format signal as Telegram message"""
        emoji = '🟢' if signal['signal'] == 'BUY' else '🔴'
        
        message = f"""
{emoji} *{signal['signal']} SIGNAL*

📊 *{signal['symbol']}*
🎯 Confidence: {signal['confidenceScore']}%

💰 Entry: ${signal['entryPrice']:.2f}
🛑 Stop Loss: ${signal['stopLoss']:.2f}
🎯 Take Profit: ${signal['takeProfit']:.2f}
📊 R:R: 1:{signal['riskRewardRatio']:.2f}

⏰ {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}
        """
        
        return message.strip()
    
    def run(self):
        """Start the bot"""
        print("Starting Telegram bot...")
        self.app.run_polling()

# Usage
if __name__ == '__main__':
    TOKEN = os.getenv('TELEGRAM_BOT_TOKEN')
    bot = TradingSignalBot(TOKEN)
    bot.run()
```

**Run the bot:**
```bash
export TELEGRAM_BOT_TOKEN="your_token_here"
python telegram_bot.py
```

---

## Cloud Functions (Serverless)

Deploy as serverless function for cost efficiency.

### Netlify Functions

**Create `/netlify/functions/send-signal.ts`:**

```typescript
import { Handler } from '@netlify/functions';

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_API = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}`;

export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const { chatId, message } = JSON.parse(event.body || '{}');

  try {
    const response = await fetch(`${TELEGRAM_API}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'Markdown'
      })
    });

    if (!response.ok) {
      throw new Error('Telegram API error');
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ success: true })
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message })
    };
  }
};
```

**Call from React:**
```typescript
async function sendTelegramSignal(signal: TradingSignal) {
  await fetch('/.netlify/functions/send-signal', {
    method: 'POST',
    body: JSON.stringify({
      chatId: '123456789',
      message: formatSignalMessage(signal)
    })
  });
}
```

---

## Message Formatting

### Rich Formatting

```typescript
// Bold
*bold text*

// Italic
_italic text_

// Code
`code`

// Link
[Link Text](https://example.com)

// Pre-formatted code block
```
code block
```
```

### Custom Keyboards

```typescript
const keyboard = {
  inline_keyboard: [
    [
      { text: '📊 Chart', url: 'https://tradingview.com/chart/' },
      { text: '📈 Analysis', callback_data: 'analysis' }
    ],
    [
      { text: '✅ Take Trade', callback_data: 'take_trade' },
      { text: '❌ Skip', callback_data: 'skip' }
    ]
  ]
};
```

### Message with Image

```typescript
// Send chart image with signal
await bot.sendPhoto(chatId, chartImageUrl, {
  caption: signalMessage,
  parse_mode: 'Markdown'
});
```

---

## User Management

### Store Subscribers in Database

**Using MongoDB:**

```typescript
import { MongoClient } from 'mongodb';

const client = new MongoClient(process.env.MONGODB_URI);
const db = client.db('trading-bot');
const subscribers = db.collection('subscribers');

// Add subscriber
await subscribers.insertOne({
  chatId: 123456789,
  username: 'john_doe',
  subscribedAt: new Date(),
  active: true
});

// Get all active subscribers
const activeUsers = await subscribers.find({ active: true }).toArray();

// Unsubscribe
await subscribers.updateOne(
  { chatId: 123456789 },
  { $set: { active: false } }
);
```

### User Preferences

```typescript
interface UserPreferences {
  chatId: number;
  symbols: string[];          // Only receive signals for these
  minConfidence: number;       // Only signals above this confidence
  signalTypes: ('BUY' | 'SELL')[]; // Filter by type
  timeframes: string[];        // Preferred timeframes
  notifications: {
    signals: boolean;
    summary: boolean;          // Daily summary
    alerts: boolean;           // Price alerts
  };
}

// Example
const user = await db.collection('preferences').findOne({ chatId });

// Only send if matches preferences
if (
  user.symbols.includes(signal.symbol) &&
  signal.confidenceScore >= user.minConfidence &&
  user.signalTypes.includes(signal.signal)
) {
  await sendSignal(user.chatId, signal);
}
```

---

## Advanced Features

### 1. Scheduled Daily Summary

```typescript
import cron from 'node-cron';

// Send daily summary at 8 AM
cron.schedule('0 8 * * *', async () => {
  const summary = await generateDailySummary();
  
  for (const subscriber of subscribers) {
    await bot.sendMessage(subscriber.chatId, summary);
  }
});

function generateDailySummary(): string {
  return `
📊 *Daily Trading Summary*
📅 ${new Date().toLocaleDateString()}

*Today's Signals:*
✅ Buy Signals: 3
❌ Sell Signals: 2
⚪ Hold: 1

*Top Performers:*
🥇 BTC/USDT: +2.5%
🥈 EUR/USD: +0.8%
🥉 ETH/USDT: +1.2%

*Overall Market:* BULLISH 📈
  `;
}
```

### 2. Price Alerts

```typescript
interface PriceAlert {
  chatId: number;
  symbol: string;
  targetPrice: number;
  condition: 'above' | 'below';
}

// Check alerts
async function checkPriceAlerts(currentPrices: Record<string, number>) {
  const alerts = await db.collection('alerts').find().toArray();
  
  for (const alert of alerts) {
    const price = currentPrices[alert.symbol];
    
    if (
      (alert.condition === 'above' && price >= alert.targetPrice) ||
      (alert.condition === 'below' && price <= alert.targetPrice)
    ) {
      await bot.sendMessage(
        alert.chatId,
        `🚨 *Price Alert!*\n\n${alert.symbol} is now $${price}\n(Target: $${alert.targetPrice})`
      );
      
      // Remove alert after triggering
      await db.collection('alerts').deleteOne({ _id: alert._id });
    }
  }
}
```

### 3. Interactive Charts

```typescript
// Generate chart and send
import { createCanvas } from 'canvas';
import { Chart } from 'chart.js';

async function sendChartWithSignal(chatId: number, signal: TradingSignal) {
  // Generate chart image
  const chartBuffer = await generateChart(signal);
  
  // Send photo with caption
  await bot.sendPhoto(chatId, chartBuffer, {
    caption: formatSignalMessage(signal),
    parse_mode: 'Markdown'
  });
}
```

### 4. Webhook Instead of Polling

More efficient for production:

```typescript
// Set webhook
await bot.setWebHook(`https://your-domain.com/api/telegram-webhook`);

// Handle webhook
export const handler: Handler = async (event) => {
  const update = JSON.parse(event.body || '{}');
  
  if (update.message) {
    const chatId = update.message.chat.id;
    const text = update.message.text;
    
    if (text === '/start') {
      // Handle command
    }
  }
  
  return { statusCode: 200, body: 'OK' };
};
```

---

## Integration with Main App

**In `/src/app/App.tsx`:**

```typescript
import { TelegramService } from '../services/telegramService';

// When new signals are generated
useEffect(() => {
  if (signals.length > 0) {
    // Send high-confidence signals to Telegram
    signals
      .filter(s => s.signal !== 'HOLD' && s.confidenceScore >= 70)
      .forEach(signal => {
        TelegramService.sendSignal(
          process.env.VITE_TELEGRAM_CHAT_ID || '',
          signal
        );
      });
  }
}, [signals]);
```

**Environment variables:**
```env
VITE_TELEGRAM_BOT_TOKEN=1234567890:ABCdefGHIjklMNOpqrsTUVwxyz
VITE_TELEGRAM_CHAT_ID=123456789
```

---

## Testing

### Test your bot locally:

```typescript
// test-telegram.ts
import { TelegramService } from './src/services/telegramService';

const testSignal = {
  symbol: 'BTC/USDT',
  signal: 'BUY',
  entryPrice: 42850,
  stopLoss: 42450,
  takeProfit: 43650,
  riskRewardRatio: 2.0,
  confidenceScore: 85,
  marketType: 'crypto',
  trendDirection: 'BULLISH',
  // ... rest of fields
};

TelegramService.sendSignal('YOUR_CHAT_ID', testSignal);
```

---

## Production Checklist

- [ ] Bot token stored securely (env variables)
- [ ] Rate limiting implemented (1 msg/second)
- [ ] Error handling for failed sends
- [ ] Subscriber management (database)
- [ ] User preferences system
- [ ] Webhook configured (not polling)
- [ ] Message formatting tested
- [ ] Commands working (/start, /stop, etc.)
- [ ] Logging configured
- [ ] Backup subscriber list

---

**Your Telegram bot is ready to send trading signals! 🚀📱**
