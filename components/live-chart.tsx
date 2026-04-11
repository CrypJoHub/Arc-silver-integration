'use client'

import { useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  ResponsiveContainer,
  Tooltip,
  ReferenceLine,
  Area,
  AreaChart
} from 'recharts'
import { TrendingUp } from 'lucide-react'

interface LiveChartProps {
  priceHistory: number[]
  currentPrice: number
  isLive: boolean
}

export function LiveChart({ priceHistory, currentPrice, isLive }: LiveChartProps) {
  const chartData = useMemo(() => {
    return priceHistory.map((price, index) => ({
      time: index,
      price,
    }))
  }, [priceHistory])

  const minPrice = Math.min(...priceHistory) - 0.1
  const maxPrice = Math.max(...priceHistory) + 0.1
  const avgPrice = priceHistory.reduce((a, b) => a + b, 0) / priceHistory.length

  return (
    <Card className="overflow-hidden border-border/50 bg-card/50 backdrop-blur">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <TrendingUp className="h-4 w-4" />
          Silver Price (XAG/USD) - Last 60 seconds
          {isLive && (
            <span className="ml-auto flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
              </span>
              <span className="text-xs text-success">Live</span>
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="h-[200px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 10, right: 20, left: 0, bottom: 10 }}
            >
              <defs>
                <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="oklch(0.78 0.02 250)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="oklch(0.78 0.02 250)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis 
                dataKey="time" 
                axisLine={false}
                tickLine={false}
                tick={false}
              />
              <YAxis 
                domain={[minPrice, maxPrice]}
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'oklch(0.60 0.015 250)', fontSize: 10 }}
                tickFormatter={(value) => `$${value.toFixed(2)}`}
                width={55}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="rounded-lg border border-border bg-popover px-3 py-2 shadow-lg">
                        <p className="font-mono text-sm font-medium">
                          ${(payload[0].value as number).toFixed(2)}
                        </p>
                      </div>
                    )
                  }
                  return null
                }}
              />
              <ReferenceLine 
                y={avgPrice} 
                stroke="oklch(0.60 0.015 250)" 
                strokeDasharray="3 3"
                strokeOpacity={0.5}
              />
              <Area
                type="monotone"
                dataKey="price"
                stroke="oklch(0.78 0.02 250)"
                strokeWidth={2}
                fill="url(#priceGradient)"
                dot={false}
                activeDot={{ r: 4, fill: 'oklch(0.78 0.02 250)' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
