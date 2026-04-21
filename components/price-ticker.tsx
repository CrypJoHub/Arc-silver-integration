'use client'

import { TrendingUp, TrendingDown, Radio } from 'lucide-react'
import type { SilverPrice } from '@/lib/types'

interface PriceTickerProps {
  price: SilverPrice
  pricePerGram: number
  isLive: boolean
  onToggleLive: () => void
}

export function PriceTicker({ 
  price, 
  pricePerGram, 
  isLive, 
  onToggleLive 
}: PriceTickerProps) {
  const isPositive = price.change24h >= 0

  return (
    <div className="relative overflow-hidden rounded-xl bg-card p-4 sm:p-6 shadow-soft-lg">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
      
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Price per ounce */}
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
              XAG/USD
            </span>
            <button
              onClick={onToggleLive}
              className={`flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider transition-colors ${
                isLive 
                  ? 'bg-success/10 text-success' 
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              <Radio className={`h-2.5 w-2.5 ${isLive ? 'animate-pulse' : ''}`} />
              {isLive ? 'LIVE' : 'PAUSED'}
            </button>
          </div>
          <div className="flex items-baseline gap-3">
            <span className="font-mono text-3xl font-bold tabular-nums tracking-tight text-foreground sm:text-4xl">
              ${price.priceUsd.toFixed(2)}
            </span>
            <div className={`flex items-center gap-1 ${
              isPositive ? 'text-success' : 'text-destructive'
            }`}>
              {isPositive ? (
                <TrendingUp className="h-4 w-4" />
              ) : (
                <TrendingDown className="h-4 w-4" />
              )}
              <span className="font-mono text-xs font-medium tabular-nums">
                {isPositive ? '+' : ''}{price.change24h.toFixed(2)} ({price.changePercent24h.toFixed(2)}%)
              </span>
            </div>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            per troy ounce
          </span>
        </div>

        {/* Divider */}
        <div className="hidden h-16 w-px bg-border/50 sm:block" />

        {/* Price per gram */}
        <div className="space-y-1">
          <span className="font-mono text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
            Price per gram
          </span>
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold tabular-nums tracking-tight text-foreground sm:text-3xl">
              ${pricePerGram.toFixed(4)}
            </span>
            <span className="font-mono text-xs text-accent">= 1 ASLV</span>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            1 ASLV = 1g silver
          </span>
        </div>

        {/* Divider */}
        <div className="hidden h-16 w-px bg-border/50 sm:block" />

        {/* 24h Range */}
        <div className="space-y-2">
          <span className="font-mono text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
            24h Range
          </span>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              ${price.low24h.toFixed(2)}
            </span>
            <div className="relative h-1.5 flex-1 min-w-[80px] rounded-full bg-muted">
              <div 
                className="absolute inset-y-0 rounded-full bg-gradient-to-r from-destructive/60 via-primary/60 to-success/60"
                style={{
                  left: '0%',
                  right: '0%',
                }}
              />
              <div 
                className="absolute top-1/2 h-2.5 w-0.5 -translate-y-1/2 rounded-full bg-foreground shadow-sm"
                style={{
                  left: `${((price.priceUsd - price.low24h) / (price.high24h - price.low24h)) * 100}%`,
                }}
              />
            </div>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              ${price.high24h.toFixed(2)}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
