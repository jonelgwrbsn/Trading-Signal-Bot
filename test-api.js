// Test script to verify API integration
import { DataService } from './src/services/dataService.js';

async function testAPIIntegration() {
  console.log('🚀 Testing API Integration...\n');

  // Test 1: Fetch BTC/USDT candles (should use real Binance API)
  console.log('1️⃣ Testing BTC/USDT candles (Real API)...');
  try {
    const candles = await DataService.fetchCandles('BTC/USDT', '1H', 5);
    console.log(`✅ Success: Received ${candles.length} candles`);
    console.log(`   Latest candle: $${candles[candles.length - 1].close.toFixed(2)}`);
  } catch (error) {
    console.log(`❌ Error: ${error.message}`);
  }
  console.log('');

  // Test 2: Fetch EUR/USD candles (should use mock data)
  console.log('2️⃣ Testing EUR/USD candles (Mock Data)...');
  try {
    const candles = await DataService.fetchCandles('EUR/USD', '1H', 5);
    console.log(`✅ Success: Received ${candles.length} candles`);
    console.log(`   Latest candle: ${candles[candles.length - 1].close.toFixed(5)}`);
  } catch (error) {
    console.log(`❌ Error: ${error.message}`);
  }
  console.log('');

  // Test 3: Get current price for BTC/USDT
  console.log('3️⃣ Testing BTC/USDT current price...');
  try {
    const price = await DataService.getCurrentPrice('BTC/USDT');
    console.log(`✅ Success: Current price $${price.toFixed(2)}`);
  } catch (error) {
    console.log(`❌ Error: ${error.message}`);
  }
  console.log('');

  // Test 4: Get market pairs
  console.log('4️⃣ Testing market pairs...');
  try {
    const markets = await DataService.getMarketPairs();
    console.log(`✅ Success: Received ${markets.length} market pairs`);
    markets.forEach(market => {
      const source = market.marketType === 'crypto' ? '🔴 API' : '🟡 Mock';
      console.log(`   ${source} ${market.symbol}: $${market.lastPrice} (${market.change24h.toFixed(2)}%)`);
    });
  } catch (error) {
    console.log(`❌ Error: ${error.message}`);
  }

  console.log('\n🎉 API Integration Test Complete!');
}

testAPIIntegration().catch(console.error);
