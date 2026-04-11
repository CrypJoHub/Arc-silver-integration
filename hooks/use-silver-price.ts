'use client'

import { useState, useEffect, useCallback } from 'react'
import type { SilverPrice } from '@/lib/types'

// Simulated real-time silver price data
// In production, this would connect to a price oracle or API
const BASE_SILVER_PRICE = 28.50 // USD per troy ounce

function generateMockPrice(basePrice: number): SilverPrice {
  const variance = (Math.random() - 0.5) * 0.5 // +/- $0.25 variance
  const currentPrice = basePrice + variance
  const change24h = (Math.random() - 0.5) * 1.5 // +/- $0.75 daily change
  
  return {
    priceUsd: currentPrice,
    change24h,
    changePercent24h: (change24h / (currentPrice - change24h)) * 100,
    high24h: currentPrice + Math.abs(change24h) + 0.3,
    low24h: currentPrice - Math.abs(change24h) - 0.2,
    timestamp: Date.now(),
  }
}

export function useSilverPrice(updateIntervalMs: number = 1000) {
  const [price, setPrice] = useState<SilverPrice>(() => generateMockPrice(BASE_SILVER_PRICE))
  const [priceHistory, setPriceHistory] = useState<number[]>([])
  const [isLive, setIsLive] = useState(true)

  // Convert troy ounce to grams (1 troy oz = 31.1035 grams)
  const pricePerGram = price.priceUsd / 31.1035

  const refreshPrice = useCallback(() => {
    const newPrice = generateMockPrice(BASE_SILVER_PRICE)
    setPrice(newPrice)
    setPriceHistory(prev => {
      const updated = [...prev, newPrice.priceUsd]
      // Keep last 60 data points (1 minute at 1s intervals)
      return updated.slice(-60)
    })
  }, [])

  useEffect(() => {
    // Initialize price history
    const initialHistory = Array.from({ length: 30 }, () => 
      BASE_SILVER_PRICE + (Math.random() - 0.5) * 0.5
    )
    setPriceHistory(initialHistory)

    // Real-time updates
    const interval = setInterval(() => {
      if (isLive) {
        refreshPrice()
      }
    }, updateIntervalMs)

    return () => clearInterval(interval)
  }, [updateIntervalMs, isLive, refreshPrice])

  const toggleLive = useCallback(() => {
    setIsLive(prev => !prev)
  }, [])

  return {
    price,
    pricePerGram,
    priceHistory,
    isLive,
    toggleLive,
    refreshPrice,
  }
}
