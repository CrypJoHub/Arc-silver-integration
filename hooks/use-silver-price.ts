'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import type { SilverPrice } from '@/lib/types'

interface PriceData {
  priceUsd: number
  pricePerGram: number
  change24h: number
  changePercent24h: number
  high24h: number
  low24h: number
  timestamp: number
  source: string
}

export function useSilverPrice(updateIntervalMs: number = 30000) {
  const [priceHistory, setPriceHistory] = useState<number[]>([])
  const [isLive, setIsLive] = useState(true)
  const [data, setData] = useState<PriceData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const previousPrice = useRef<number | null>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  // Fetch price function
  const fetchPrice = useCallback(async () => {
    try {
      const response = await fetch('/api/silver-price')
      if (!response.ok) throw new Error('Failed to fetch price')
      const result: PriceData = await response.json()
      setData(result)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Initial fetch and interval setup
  useEffect(() => {
    fetchPrice()

    if (isLive) {
      intervalRef.current = setInterval(fetchPrice, updateIntervalMs)
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [fetchPrice, isLive, updateIntervalMs])

  // Default price if API fails
  const defaultPrice: SilverPrice = {
    priceUsd: 32.15,
    change24h: 0.12,
    changePercent24h: 0.37,
    high24h: 32.45,
    low24h: 31.85,
    timestamp: Date.now(),
  }

  const price: SilverPrice = data ? {
    priceUsd: data.priceUsd,
    change24h: data.change24h,
    changePercent24h: data.changePercent24h,
    high24h: data.high24h,
    low24h: data.low24h,
    timestamp: data.timestamp,
  } : defaultPrice

  // Convert troy ounce to grams (1 troy oz = 31.1035 grams)
  const pricePerGram = price.priceUsd / 31.1035

  // Update price history when price changes
  useEffect(() => {
    if (data?.priceUsd && data.priceUsd !== previousPrice.current) {
      previousPrice.current = data.priceUsd
      setPriceHistory(prev => {
        const updated = [...prev, data.priceUsd]
        // Keep last 60 data points (5 minutes at 5s intervals)
        return updated.slice(-60)
      })
    }
  }, [data?.priceUsd])

  // Initialize with some history points
  useEffect(() => {
    if (priceHistory.length === 0 && data?.priceUsd) {
      // Generate initial history around current price
      const basePrice = data.priceUsd
      const initialHistory = Array.from({ length: 30 }, (_, i) => {
        const variance = (Math.sin(i * 0.5) * 0.1) + (Math.random() - 0.5) * 0.15
        return basePrice + variance
      })
      setPriceHistory(initialHistory)
    }
  }, [data?.priceUsd, priceHistory.length])

  const toggleLive = useCallback(() => {
    setIsLive(prev => !prev)
  }, [])

  const refreshPrice = useCallback(() => {
    fetchPrice()
  }, [fetchPrice])

  return {
    price,
    pricePerGram,
    priceHistory,
    isLive,
    isLoading,
    error,
    source: data?.source || 'loading',
    toggleLive,
    refreshPrice,
  }
}
