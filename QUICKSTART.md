# Quick Start Guide

Get your Trading Signal Bot running in 5 minutes!

## 🚀 Option 1: Run Locally (Fastest)

### Step 1: Download or Clone

```bash
# If you have the files already, skip this step
# Otherwise clone from your repository:
# git clone your-repo-url
# cd trading-signal-bot
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Start Development Server

```bash
npm run dev
```

### Step 4: Open in Browser

```
http://localhost:5173
```

**That's it! 🎉** You should see the trading dashboard with signals for BTC/USDT, ETH/USDT, EUR/USD, and GBP/USD.

---

## 🌐 Option 2: Deploy Online (5 minutes)

### Deploy to Netlify (Recommended)

1. **Build the project**
```bash
npm run build
```

2. **Drag & Drop Deploy**
- Go to [app.netlify.com/drop](https://app.netlify.com/drop)
- Drag the `dist` folder
- Get your live URL instantly!

**OR** use CLI:

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Deploy
netlify deploy --prod --dir=dist
```

Your bot is now live! 🌍

---

## 📱 Option 3: One-Click Deploy

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy)

Just click and follow the prompts!

---

## 🔧 What You Get Out of the Box

### Markets Monitored
- ✅ **BTC/USDT** (Bitcoin)
- ✅ **ETH/USDT** (Ethereum)
- ✅ **EUR/USD** (Euro/Dollar)
- ✅ **GBP/USD** (Pound/Dollar)

### Features Enabled
- ✅ Multi-timeframe analysis (1H + 15M)
- ✅ EMA 200/50 trend detection
- ✅ RSI momentum analysis
- ✅ Volume confirmation
- ✅ Automatic signal generation
- ✅ Risk/reward calculation
- ✅ Interactive charts
- ✅ Position size calculator
- ✅ Real-time updates (every 60s)

### Signal Types
- 🟢 **BUY** - Long entry signals
- 🔴 **SELL** - Short entry signals
- ⚪ **HOLD** - No clear setup

---

## 📊 Understanding Your First Signal

When you open the dashboard, you'll see signal cards like this:

```
┌─────────────────────────────────────┐
│ BTC/USDT              [🟢 BUY]      │
│ CRYPTO                              │
│ 📈 BULLISH • 1H / 15M               │
├─────────────────────────────────────┤
│ 💵 Entry:      $42,850.50           │
│ 🛑 Stop Loss:  $42,450.20           │
│ 🎯 Take Profit: $43,650.80          │
│ 📊 R:R:        1:2.00                │
├─────────────────────────────────────┤
│ Confidence: 85%                     │
└─────────────────────────────────────┘
```

**What this means:**
- **Signal**: BUY means look for long entry
- **Entry**: Price to enter the trade
- **Stop Loss**: Exit here if wrong (limit loss)
- **Take Profit**: Exit here if right (take profit)
- **R:R**: Risk-Reward ratio (1:2 means risk $1 to make $2)
- **Confidence**: How strong the signal is (0-100%)

---

## 🎯 How to Use the Signals

### Method 1: Manual Trading (Recommended)

1. **Review the signal** - Check confidence score (prefer 70%+)
2. **Verify on your chart** - Confirm the setup looks good
3. **Calculate position size** - Use the Risk Calculator tab
4. **Place orders manually** - On your exchange/broker
5. **Set stop loss & take profit** - As shown in the signal

### Method 2: Signal Alerts

1. **Integrate Telegram** (see TELEGRAM_INTEGRATION.md)
2. **Receive instant notifications**
3. **Act on high-confidence signals**

### Method 3: Copy Trading

1. **Note the signal parameters**
2. **Enter same trade on your platform**
3. **Use the exact SL/TP levels**

---

## ⚙️ Quick Configuration

### Change Update Frequency

In `/src/app/App.tsx`, line ~44:

```typescript
// Change from 60000 (60 seconds) to your preference
const interval = setInterval(() => {
  fetchAllSignals();
}, 30000); // 30 seconds
```

### Adjust Confidence Threshold

In `/src/services/strategyService.ts`, line ~114:

```typescript
// Only show signals with 60%+ confidence
if (confidence >= 60 && signal !== 'HOLD') {
  signal = 'BUY'; // or 'SELL'
}
```

Change `60` to your preferred threshold:
- `70` = Fewer but higher quality signals
- `50` = More signals but lower quality

### Add More Trading Pairs

In `/src/services/dataService.ts`, line ~59:

```typescript
static getMarketPairs(): MarketPair[] {
  return [
    // Existing pairs
    { symbol: 'BTC/USDT', ... },
    { symbol: 'ETH/USDT', ... },
    
    // Add your pairs
    { symbol: 'SOL/USDT', name: 'Solana', marketType: 'crypto', ... },
    { symbol: 'USD/JPY', name: 'Dollar/Yen', marketType: 'forex', ... },
  ];
}
```

---

## 🔌 Connect to Real Data

Currently using **mock data** for demo purposes.

### Quick Setup for Real Crypto Data (Binance)

1. **Install CCXT**
```bash
npm install ccxt
```

2. **Replace mock data** in `/src/services/dataService.ts`:

```typescript
import ccxt from 'ccxt';

const exchange = new ccxt.binance({ enableRateLimit: true });

static async fetchCandles(symbol: string, timeframe: string, limit: number) {
  const ohlcv = await exchange.fetchOHLCV(
    symbol,
    timeframe.toLowerCase(),
    undefined,
    limit
  );
  
  return ohlcv.map(([timestamp, open, high, low, close, volume]) => ({
    timestamp, open, high, low, close, volume
  }));
}
```

3. **Restart server**
```bash
npm run dev
```

**Now you have real Binance data!** 📊

For detailed API integration, see [API_INTEGRATION_EXAMPLES.md](API_INTEGRATION_EXAMPLES.md)

---

## 📱 Mobile Access

The dashboard is fully responsive! Just open on your phone:

```
http://your-deployment-url.com
```

Or for local testing:
```
http://YOUR_LOCAL_IP:5173
```

Find your local IP:
```bash
# Mac/Linux
ifconfig | grep "inet "

# Windows
ipconfig
```

---

## 🚨 Common Issues & Fixes

### Issue: "Module not found"

**Fix:**
```bash
rm -rf node_modules package-lock.json
npm install
```

### Issue: "Port 5173 already in use"

**Fix:**
```bash
# Kill the process
npx kill-port 5173

# Or use different port
npm run dev -- --port 3000
```

### Issue: Charts not displaying

**Fix:**
```bash
# Clear browser cache
# Or hard refresh: Ctrl+Shift+R (Windows) / Cmd+Shift+R (Mac)
```

### Issue: Signals not updating

**Fix:**
- Click the Refresh button
- Check browser console for errors (F12)
- Restart dev server

---

## 📚 Next Steps

Now that you're running, explore:

1. **[README.md](README.md)** - Full documentation
2. **[API_INTEGRATION_EXAMPLES.md](API_INTEGRATION_EXAMPLES.md)** - Connect real APIs
3. **[TELEGRAM_INTEGRATION.md](TELEGRAM_INTEGRATION.md)** - Get alerts on phone
4. **[DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)** - Production deployment
5. **[EXTENSION_IDEAS.md](EXTENSION_IDEAS.md)** - Advanced features

---

## 💡 Tips for Best Results

### Signal Quality
- ✅ Trust signals with 70%+ confidence
- ✅ Wait for volume confirmation
- ✅ Check both timeframes align
- ⚠️ Avoid trading during major news events

### Risk Management
- ✅ Never risk more than 1-2% per trade
- ✅ Always use stop losses
- ✅ Don't move stop loss against you
- ✅ Take partial profits at R:R 1:1

### System Usage
- ✅ Monitor multiple timeframes
- ✅ Use the position size calculator
- ✅ Keep a trading journal
- ⚠️ This is a tool, not financial advice

---

## 🤝 Get Help

### Resources
- **Documentation**: Check the `.md` files in this project
- **Browser Console**: Press F12 to see errors
- **Network Tab**: Check if data is loading

### Debugging

```bash
# Check if build works
npm run build
npm run preview

# Clear everything and reinstall
rm -rf node_modules dist .vite
npm install
npm run dev
```

---

## ✅ Success Checklist

After setup, you should have:

- [ ] Dashboard loads in browser
- [ ] See 4 market pairs (BTC, ETH, EUR/USD, GBP/USD)
- [ ] Signals display (BUY/SELL/HOLD)
- [ ] Charts render correctly
- [ ] Confidence scores show
- [ ] Risk calculator works
- [ ] Refresh button updates signals
- [ ] Responsive on mobile

**All checked? You're ready to trade! 🎉**

---

## 🎓 Learning Resources

### Trading Basics
- [Investopedia](https://www.investopedia.com/) - Trading education
- [BabyPips](https://www.babypips.com/) - Forex basics
- [TradingView](https://www.tradingview.com/education/) - Technical analysis

### Strategy Deep Dive
- Multi-timeframe analysis
- EMA crossover strategies
- RSI divergence trading
- Volume analysis

### Risk Management
- Position sizing
- Stop loss placement
- Risk-reward ratios
- Portfolio management

---

## ⚠️ Important Disclaimer

**READ THIS CAREFULLY:**

- 📊 This is an **educational tool** for learning trading concepts
- 💡 Signals are **not financial advice**
- 🎓 **Always do your own research** before trading
- 💰 **Never risk money you can't afford to lose**
- 📉 Past performance ≠ future results
- 🧪 **Test on paper trading accounts first**

Trading involves substantial risk. Consult a financial advisor before making any investment decisions.

---

## 🚀 Ready to Go!

You now have a fully functional trading signal bot!

**Quick access:**
- Local: `http://localhost:5173`
- Live: `your-netlify-url.netlify.app`

**Start monitoring markets and good luck! 📈**

---

*Built with ❤️ for traders who code*
