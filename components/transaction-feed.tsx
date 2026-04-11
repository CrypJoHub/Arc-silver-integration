'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  ArrowRight, 
  ArrowUpDown, 
  CheckCircle2, 
  Clock,
  Zap
} from 'lucide-react'

interface Transaction {
  id: string
  type: 'bridge' | 'swap'
  amount: number
  token: string
  status: 'completed' | 'pending'
  timestamp: number
  finality: number // ms
}

// Generate mock real-time transactions for demo
function generateMockTransaction(): Transaction {
  const types: ('bridge' | 'swap')[] = ['bridge', 'swap']
  const type = types[Math.floor(Math.random() * types.length)]
  
  return {
    id: `tx_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    type,
    amount: Math.floor(Math.random() * 5000) + 100,
    token: type === 'bridge' ? 'USDC' : Math.random() > 0.5 ? 'USDC' : 'DSLV',
    status: 'completed',
    timestamp: Date.now(),
    finality: Math.floor(Math.random() * 400) + 200, // 200-600ms
  }
}

export function TransactionFeed() {
  const [transactions, setTransactions] = useState<Transaction[]>([])

  useEffect(() => {
    // Initial transactions
    const initial = Array.from({ length: 5 }, generateMockTransaction)
    setTransactions(initial)

    // Add new transaction every 2-5 seconds
    const interval = setInterval(() => {
      setTransactions(prev => {
        const newTx = generateMockTransaction()
        return [newTx, ...prev.slice(0, 9)]
      })
    }, Math.random() * 3000 + 2000)

    return () => clearInterval(interval)
  }, [])

  const formatTime = (timestamp: number) => {
    const seconds = Math.floor((Date.now() - timestamp) / 1000)
    if (seconds < 60) return `${seconds}s ago`
    return `${Math.floor(seconds / 60)}m ago`
  }

  return (
    <Card className="overflow-hidden border-border/50 bg-card/50 backdrop-blur">
      <CardHeader className="border-b border-border/50 pb-3">
        <CardTitle className="flex items-center justify-between text-sm font-medium">
          <span className="text-muted-foreground">Recent Transactions</span>
          <div className="flex items-center gap-1.5 text-success">
            <Zap className="h-3.5 w-3.5" />
            <span className="text-xs">Sub-second finality</span>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="divide-y divide-border/30">
          {transactions.map((tx, index) => (
            <div 
              key={tx.id}
              className={`flex items-center justify-between px-4 py-3 transition-all ${
                index === 0 ? 'bg-success/5 animate-in fade-in slide-in-from-top-2 duration-300' : ''
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`flex h-8 w-8 items-center justify-center rounded-full ${
                  tx.type === 'bridge' 
                    ? 'bg-gradient-to-br from-[#9945FF]/20 to-[#14F195]/20' 
                    : 'bg-primary/10'
                }`}>
                  {tx.type === 'bridge' ? (
                    <ArrowRight className="h-4 w-4 text-accent" />
                  ) : (
                    <ArrowUpDown className="h-4 w-4 text-primary" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium">
                    {tx.type === 'bridge' ? 'Bridge' : 'Swap'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {tx.amount.toLocaleString()} {tx.token}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-1.5 text-success">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span className="text-xs font-medium">{tx.finality}ms</span>
                </div>
                <p className="text-[10px] text-muted-foreground">
                  {formatTime(tx.timestamp)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
