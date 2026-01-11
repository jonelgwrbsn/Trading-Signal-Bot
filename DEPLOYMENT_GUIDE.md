# Deployment Guide

Complete guide to deploying your Trading Signal Bot to production.

## Table of Contents

1. [Quick Deploy (No API Integration)](#quick-deploy-no-api-integration)
2. [Deploy with Real APIs](#deploy-with-real-apis)
3. [Platform-Specific Guides](#platform-specific-guides)
4. [Custom Domain Setup](#custom-domain-setup)
5. [Environment Variables](#environment-variables)
6. [SSL & Security](#ssl--security)

---

## Quick Deploy (No API Integration)

This works out of the box with mock data - perfect for testing and demos.

### Option 1: Netlify (Easiest)

1. **Build the project locally**
```bash
npm install
npm run build
```

2. **Deploy via Netlify CLI**
```bash
# Install Netlify CLI
npm install -g netlify-cli

# Login to Netlify
netlify login

# Deploy
netlify deploy --prod --dir=dist
```

3. **Or drag & drop**
- Go to [app.netlify.com/drop](https://app.netlify.com/drop)
- Drag the `dist` folder
- Get instant live URL

**Your app is now live!** 🎉

---

### Option 2: Vercel

1. **Install Vercel CLI**
```bash
npm install -g vercel
```

2. **Deploy**
```bash
vercel --prod
```

3. **Or use GitHub integration**
- Push to GitHub
- Connect repository on [vercel.com](https://vercel.com)
- Auto-deploys on every push

---

### Option 3: GitHub Pages

1. **Install gh-pages**
```bash
npm install --save-dev gh-pages
```

2. **Add to package.json**
```json
{
  "scripts": {
    "predeploy": "npm run build",
    "deploy": "gh-pages -d dist"
  },
  "homepage": "https://yourusername.github.io/trading-bot"
}
```

3. **Deploy**
```bash
npm run deploy
```

4. **Enable GitHub Pages**
- Go to repository Settings → Pages
- Source: `gh-pages` branch
- Your site is at `https://yourusername.github.io/trading-bot`

---

## Deploy with Real APIs

### Architecture

```
┌─────────────────┐
│   React App     │ (Static hosting: Netlify, Vercel, etc.)
│   (Frontend)    │
└────────┬────────┘
         │
         ├── HTTPS ──→ Binance API (Direct)
         │
         └── HTTPS ──→ Your Backend Server
                       │
                       └── MT5 Bridge (Python)
```

### Step 1: Deploy Frontend

Same as Quick Deploy above, but add environment variables:

**On Netlify:**
```bash
# Go to Site settings → Environment variables
VITE_BINANCE_API_KEY=your_key
VITE_MT5_API_URL=https://your-backend.com/api
VITE_ENABLE_REAL_DATA=true
```

**On Vercel:**
```bash
# Project Settings → Environment Variables
VITE_BINANCE_API_KEY=your_key
VITE_MT5_API_URL=https://your-backend.com/api
VITE_ENABLE_REAL_DATA=true
```

### Step 2: Deploy MT5 Bridge (Backend)

You need a server for the Python MT5 bridge. Options:

#### A. DigitalOcean Droplet

1. **Create Droplet**
```bash
# Ubuntu 22.04 LTS
# Basic Plan: $6/month
```

2. **SSH into server**
```bash
ssh root@your-server-ip
```

3. **Install dependencies**
```bash
# Update system
apt update && apt upgrade -y

# Install Python
apt install python3 python3-pip -y

# Install Wine (for MT5 on Linux)
dpkg --add-architecture i386
apt update
apt install wine64 wine32 -y

# Install MetaTrader 5
# Download MT5 terminal and install using Wine
# Or use a Windows VPS instead
```

4. **Setup application**
```bash
# Clone your repo or upload files
git clone your-repo-url
cd your-repo

# Install Python packages
pip3 install flask flask-cors MetaTrader5 pandas gunicorn

# Create systemd service
nano /etc/systemd/system/mt5-bridge.service
```

5. **Service file** (`/etc/systemd/system/mt5-bridge.service`):
```ini
[Unit]
Description=MT5 Trading Bridge API
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=/root/trading-bot
ExecStart=/usr/bin/python3 /root/trading-bot/mt5_server.py
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

6. **Start service**
```bash
systemctl daemon-reload
systemctl enable mt5-bridge
systemctl start mt5-bridge
systemctl status mt5-bridge
```

7. **Setup Nginx reverse proxy**
```bash
apt install nginx -y

# Create config
nano /etc/nginx/sites-available/mt5-bridge
```

**Nginx config:**
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        
        # CORS headers
        add_header Access-Control-Allow-Origin *;
        add_header Access-Control-Allow-Methods 'GET, POST, OPTIONS';
        add_header Access-Control-Allow-Headers 'Content-Type';
    }
}
```

8. **Enable and start**
```bash
ln -s /etc/nginx/sites-available/mt5-bridge /etc/nginx/sites-enabled/
nginx -t
systemctl restart nginx
```

9. **Install SSL with Let's Encrypt**
```bash
apt install certbot python3-certbot-nginx -y
certbot --nginx -d your-domain.com
```

Now your MT5 bridge is at `https://your-domain.com/api`

#### B. Heroku (Easier, but MT5 won't work)

Heroku doesn't support MT5, but you can use it for other backends:

```bash
# Install Heroku CLI
curl https://cli-assets.heroku.com/install.sh | sh

# Login
heroku login

# Create app
heroku create your-app-name

# Deploy
git push heroku main

# Set environment variables
heroku config:set SOME_VAR=value
```

#### C. AWS EC2

Similar to DigitalOcean, but:
1. Launch EC2 instance (t2.micro for free tier)
2. Use Windows Server AMI (MT5 works natively)
3. Install MetaTrader 5
4. Run Python bridge
5. Configure security groups (open port 5000)

---

## Platform-Specific Guides

### Netlify Detailed Setup

1. **netlify.toml** (in project root):
```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[build.environment]
  NODE_VERSION = "18"
```

2. **Deploy**
```bash
netlify deploy --prod
```

3. **Custom domain**
```bash
netlify domains:add your-domain.com
# Follow DNS instructions
```

---

### Vercel Detailed Setup

1. **vercel.json** (in project root):
```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "framework": "vite",
  "rewrites": [
    { "source": "/(.*)", "destination": "/" }
  ]
}
```

2. **Deploy via GitHub**
- Push to GitHub
- Import on Vercel
- Auto-deploy on push

---

### Firebase Hosting

1. **Install Firebase CLI**
```bash
npm install -g firebase-tools
```

2. **Initialize**
```bash
firebase login
firebase init hosting
# Choose "dist" as public directory
# Configure as single-page app: Yes
```

3. **Deploy**
```bash
npm run build
firebase deploy
```

---

### AWS S3 + CloudFront

1. **Create S3 bucket**
```bash
aws s3 mb s3://your-bucket-name
```

2. **Enable static hosting**
```bash
aws s3 website s3://your-bucket-name \
  --index-document index.html \
  --error-document index.html
```

3. **Upload files**
```bash
npm run build
aws s3 sync dist/ s3://your-bucket-name --acl public-read
```

4. **Create CloudFront distribution**
- Origin: Your S3 bucket
- Default root object: `index.html`
- Error pages: 404 → /index.html (200)

5. **Update DNS**
- Point CNAME to CloudFront distribution

---

## Custom Domain Setup

### Netlify

```bash
# Add domain
netlify domains:add your-domain.com

# Configure DNS (at your domain registrar):
# Type: CNAME
# Name: www
# Value: your-site.netlify.app

# Type: A
# Name: @
# Value: 75.2.60.5 (Netlify's IP)
```

### Vercel

```bash
# Add domain in dashboard
# Configure DNS:
# Type: CNAME
# Name: @
# Value: cname.vercel-dns.com
```

### Cloudflare (Recommended for HTTPS)

1. **Add site to Cloudflare**
2. **Update nameservers at registrar**
3. **Add DNS records**
```
Type: CNAME
Name: @
Content: your-app.netlify.app (or vercel.app)
Proxy: Enabled (orange cloud)
```
4. **SSL/TLS: Full**
5. **Auto-minify: JavaScript, CSS, HTML**

---

## Environment Variables

### Development (.env.local)
```env
VITE_BINANCE_API_KEY=dev_key
VITE_MT5_API_URL=http://localhost:5000/api
VITE_ENABLE_REAL_DATA=false
```

### Production (Platform Config)

**Netlify:**
```bash
netlify env:set VITE_BINANCE_API_KEY "prod_key"
netlify env:set VITE_MT5_API_URL "https://api.yourdomain.com"
netlify env:set VITE_ENABLE_REAL_DATA "true"
```

**Vercel:**
```bash
vercel env add VITE_BINANCE_API_KEY production
# Enter value when prompted
```

**GitHub Actions:**
```yaml
# .github/workflows/deploy.yml
env:
  VITE_BINANCE_API_KEY: ${{ secrets.BINANCE_API_KEY }}
  VITE_MT5_API_URL: ${{ secrets.MT5_API_URL }}
```

---

## SSL & Security

### Force HTTPS

**Netlify:**
- Automatic HTTPS with Let's Encrypt
- Force HTTPS: Site settings → HTTPS → Force HTTPS

**Nginx:**
```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl;
    server_name your-domain.com;
    
    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
    
    # ... rest of config
}
```

### Security Headers

Add to Netlify (`netlify.toml`):
```toml
[[headers]]
  for = "/*"
  [headers.values]
    X-Frame-Options = "DENY"
    X-Content-Type-Options = "nosniff"
    X-XSS-Protection = "1; mode=block"
    Referrer-Policy = "strict-origin-when-cross-origin"
    Content-Security-Policy = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';"
```

### API Key Security

**NEVER expose API keys in frontend code!**

For Binance, use a backend proxy:

```typescript
// Instead of direct API calls:
// ❌ const binance = new ccxt.binance({ apiKey: 'exposed_key' })

// Use a backend proxy:
// ✅ const response = await fetch('/api/binance-proxy/candles')
```

**Backend proxy** (Node.js/Express):
```javascript
const express = require('express');
const ccxt = require('ccxt');

const app = express();
const binance = new ccxt.binance({
  apiKey: process.env.BINANCE_API_KEY,
  secret: process.env.BINANCE_SECRET
});

app.get('/api/binance-proxy/candles/:symbol/:timeframe', async (req, res) => {
  const { symbol, timeframe } = req.params;
  const candles = await binance.fetchOHLCV(symbol, timeframe);
  res.json(candles);
});

app.listen(3000);
```

---

## Monitoring & Logs

### Netlify Logs
```bash
netlify logs
```

### Vercel Logs
```bash
vercel logs
```

### Server Logs (Systemd)
```bash
journalctl -u mt5-bridge -f
```

### Error Tracking

Add Sentry for error tracking:

```bash
npm install @sentry/react
```

```typescript
import * as Sentry from "@sentry/react";

Sentry.init({
  dsn: "your-sentry-dsn",
  environment: import.meta.env.MODE,
  tracesSampleRate: 1.0,
});
```

---

## Performance Optimization

### Build Optimization

**vite.config.ts:**
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          charts: ['recharts'],
        }
      }
    },
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
      }
    }
  }
});
```

### CDN Caching

**Netlify/Vercel:** Automatic

**CloudFront:**
- Default TTL: 86400 (1 day)
- Min TTL: 0
- Max TTL: 31536000 (1 year)

---

## CI/CD Pipeline

### GitHub Actions

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Build
        run: npm run build
        env:
          VITE_BINANCE_API_KEY: ${{ secrets.BINANCE_API_KEY }}
          VITE_MT5_API_URL: ${{ secrets.MT5_API_URL }}
      
      - name: Deploy to Netlify
        uses: netlify/actions/cli@master
        env:
          NETLIFY_AUTH_TOKEN: ${{ secrets.NETLIFY_AUTH_TOKEN }}
          NETLIFY_SITE_ID: ${{ secrets.NETLIFY_SITE_ID }}
        with:
          args: deploy --prod --dir=dist
```

---

## Backup & Disaster Recovery

### Database Backups

If you add a database later:

```bash
# MongoDB
mongodump --uri="mongodb://..." --out=backup/

# PostgreSQL
pg_dump dbname > backup.sql
```

### Automated Backups

```bash
# Cron job (daily at 2 AM)
0 2 * * * /usr/bin/backup.sh

# backup.sh
#!/bin/bash
mongodump --out=/backups/$(date +\%Y-\%m-\%d)
```

---

## Cost Estimation

### Free Tier (Recommended for Testing)

- **Frontend:** Netlify/Vercel Free (100GB bandwidth)
- **Backend:** N/A (using mock data)
- **Total:** $0/month

### With Real APIs (Small Scale)

- **Frontend:** Netlify Pro ($19/month) or Vercel Pro ($20/month)
- **Backend:** DigitalOcean Droplet ($6/month)
- **Domain:** $12/year
- **Total:** ~$25-26/month

### Production Scale

- **Frontend:** Vercel Pro ($20/month)
- **Backend:** DigitalOcean $12/month (2GB RAM)
- **Database:** MongoDB Atlas Free Tier
- **CDN:** CloudFlare Free
- **Monitoring:** Sentry Free Tier
- **Total:** ~$32/month

---

## Checklist Before Going Live

- [ ] Test all features locally
- [ ] Run production build: `npm run build`
- [ ] Test production build: `npm run preview`
- [ ] Set environment variables
- [ ] Configure custom domain
- [ ] Enable HTTPS/SSL
- [ ] Add security headers
- [ ] Setup error tracking (Sentry)
- [ ] Test API integrations
- [ ] Setup monitoring/alerts
- [ ] Create backups
- [ ] Document deployment process
- [ ] Test on mobile devices
- [ ] Performance audit (Lighthouse)
- [ ] SEO optimization (meta tags)

---

## Troubleshooting

### Build Fails

```bash
# Clear cache
rm -rf node_modules
rm package-lock.json
npm install
npm run build
```

### Environment Variables Not Working

```bash
# Must start with VITE_
VITE_MY_VAR=value  # ✅ Works
MY_VAR=value        # ❌ Won't work

# Rebuild after changing env vars
npm run build
```

### CORS Errors

Add to backend:
```python
from flask_cors import CORS
CORS(app, origins=["https://your-domain.com"])
```

### 404 on Refresh

Configure redirects to `index.html`:

**Netlify (`netlify.toml`):**
```toml
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

**Nginx:**
```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

---

## Support

Need help deploying? Check:
1. Platform documentation (Netlify, Vercel, etc.)
2. GitHub Issues
3. Community Discord/Slack

---

**Ready to deploy? Start with the Quick Deploy section! 🚀**
