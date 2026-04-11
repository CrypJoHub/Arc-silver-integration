'use client'

import { useEffect, useState } from 'react'
import { Activity, CheckCircle2, Clock, AlertCircle } from 'lucide-react'

interface NetworkStatusProps {
  chain: 'solana' | 'arc' | null
}

interface NetworkHealth {
  status: 'healthy' | 'degraded' | 'down'
  latency: number
  blockHeight: number
  tps: number
}

export function NetworkStatus({ chain }: NetworkStatusProps) {
  const [solanaHealth, setSolanaHealth] = useState<NetworkHealth>({
    status: 'healthy',
    latency: 0,
    blockHeight: 0,
    tps: 0,
  })

  const [arcHealth, setArcHealth] = useState<NetworkHealth>({
    status: 'healthy',
    latency: 0,
    blockHeight: 0,
    tps: 0,
  })

  useEffect(() => {
    // Simulate network health updates
    const updateHealth = () => {
      setSolanaHealth({
        status: Math.random() > 0.05 ? 'healthy' : 'degraded',
        latency: Math.floor(Math.random() * 50) + 20,
        blockHeight: 250000000 + Math.floor(Math.random() * 1000),
        tps: 3000 + Math.floor(Math.random() * 1000),
      })

      setArcHealth({
        status: 'healthy',
        latency: Math.floor(Math.random() * 20) + 5, // Arc is faster
        blockHeight: 10000000 + Math.floor(Math.random() * 100),
        tps: 10000 + Math.floor(Math.random() * 2000),
      })
    }

    updateHealth()
    const interval = setInterval(updateHealth, 5000)
    return () => clearInterval(interval)
  }, [])

  const getStatusIcon = (status: NetworkHealth['status']) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle2 className="h-3.5 w-3.5 text-success" />
      case 'degraded':
        return <Clock className="h-3.5 w-3.5 text-yellow-500" />
      case 'down':
        return <AlertCircle className="h-3.5 w-3.5 text-destructive" />
    }
  }

  const getStatusText = (status: NetworkHealth['status']) => {
    switch (status) {
      case 'healthy':
        return 'Operational'
      case 'degraded':
        return 'Degraded'
      case 'down':
        return 'Down'
    }
  }

  return (
    <div className="rounded-lg border border-border/50 bg-card/50 p-4 space-y-4">
      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <Activity className="h-4 w-4" />
        Network Status
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Solana */}
        <div className={`rounded-lg border p-3 space-y-2 ${
          chain === 'solana' ? 'border-primary/50 bg-primary/5' : 'border-border/30 bg-muted/20'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-5 w-5 rounded-full bg-gradient-to-br from-[#9945FF] to-[#14F195]" />
              <span className="font-medium text-sm">Solana</span>
            </div>
            <div className="flex items-center gap-1">
              {getStatusIcon(solanaHealth.status)}
              <span className="text-xs">{getStatusText(solanaHealth.status)}</span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div>
              <p className="text-muted-foreground">Latency</p>
              <p className="font-mono">{solanaHealth.latency}ms</p>
            </div>
            <div>
              <p className="text-muted-foreground">Block</p>
              <p className="font-mono">{(solanaHealth.blockHeight / 1000000).toFixed(1)}M</p>
            </div>
            <div>
              <p className="text-muted-foreground">TPS</p>
              <p className="font-mono">{solanaHealth.tps.toLocaleString()}</p>
            </div>
          </div>
        </div>

        {/* Arc */}
        <div className={`rounded-lg border p-3 space-y-2 ${
          chain === 'arc' ? 'border-accent/50 bg-accent/5' : 'border-border/30 bg-muted/20'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-5 w-5 rounded-full bg-accent" />
              <span className="font-medium text-sm">Arc</span>
            </div>
            <div className="flex items-center gap-1">
              {getStatusIcon(arcHealth.status)}
              <span className="text-xs">{getStatusText(arcHealth.status)}</span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div>
              <p className="text-muted-foreground">Latency</p>
              <p className="font-mono text-success">{arcHealth.latency}ms</p>
            </div>
            <div>
              <p className="text-muted-foreground">Block</p>
              <p className="font-mono">{(arcHealth.blockHeight / 1000000).toFixed(1)}M</p>
            </div>
            <div>
              <p className="text-muted-foreground">TPS</p>
              <p className="font-mono text-success">{arcHealth.tps.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>

      <p className="text-[10px] text-center text-muted-foreground">
        Arc features sub-second deterministic finality
      </p>
    </div>
  )
}
