# MK Signal Analysis

A standalone market overview and technical-analysis dashboard.

## Current functionality
- Live cryptocurrency ticker updates from Binance public WebSocket streams.
- OHLC candle retrieval for BTC, ETH, BNB, SOL, XRP and ADA against USDT.
- 5m, 15m, 1h, 4h and 1d timeframe selection.
- Technical baseline using EMA(12), EMA(26) and RSI(14).
- Analyze Market expands a detail panel from the selected market card.
- Forex pairs and gold are listed as awaiting a configured provider. No fabricated prices are displayed.

## Run
Open `index.html` in a modern browser, or serve this folder with any static web server.

## Important
Signal percentages are normalized technical-score readings, not probabilities of profit. The initial scoring model is an educational baseline and has not been backtested or validated. No entry, stop-loss or take-profit is generated until explicit risk-management rules are agreed and implemented.

Binance public market endpoints are subject to availability, geographic access, and rate limits. A production release should move market-data access behind a backend service and add a second provider/fallback. Forex and XAU/USD require a separate market-data provider and credentials; none are hardcoded here.
