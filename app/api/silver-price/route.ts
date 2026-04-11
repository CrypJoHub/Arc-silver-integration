import { NextResponse } from 'next/server'

// Base silver price (would come from real API in production)
const BASE_PRICE = 28.50

export async function GET() {
  // In production, this would fetch from:
  // - A commodities API (e.g., Metals-API, Goldapi.io)
  // - A Chainlink price feed
  // - Multiple sources for redundancy

  const variance = (Math.random() - 0.5) * 0.5
  const currentPrice = BASE_PRICE + variance
  const change24h = (Math.random() - 0.5) * 1.5

  const data = {
    symbol: 'XAG',
    priceUsd: currentPrice,
    pricePerGram: currentPrice / 31.1035,
    change24h,
    changePercent24h: (change24h / (currentPrice - change24h)) * 100,
    high24h: currentPrice + Math.abs(change24h) + 0.3,
    low24h: currentPrice - Math.abs(change24h) - 0.2,
    timestamp: Date.now(),
    source: 'simulated', // Would be 'chainlink' or 'metals-api' in production
  }

  return NextResponse.json(data, {
    headers: {
      'Cache-Control': 'no-store, max-age=0',
    },
  })
}
