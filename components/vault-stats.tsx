'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { 
  Building2, 
  Coins, 
  TrendingUp, 
  MapPin,
  Shield,
  RefreshCw
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { VaultStats as VaultStatsType, VaultLocation } from '@/lib/types'

interface VaultStatsProps {
  stats: VaultStatsType
  pricePerGram: number
  isLoading: boolean
  onRefresh: () => void
}

function VaultLocationCard({ location }: { location: VaultLocation }) {
  const utilizationPercent = (location.silverHeld / location.capacity) * 100
  
  return (
    <div className="rounded-lg border border-border/30 bg-muted/20 p-4 space-y-3">
      <div className="flex items-start justify-between">
        <div>
          <h4 className="font-mono text-sm font-medium">{location.name}</h4>
          <div className="flex items-center gap-1 mt-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            <MapPin className="h-3 w-3" />
            <span>{location.city}, {location.country}</span>
          </div>
        </div>
        <Shield className="h-4 w-4 text-success" />
      </div>
      
      <div className="space-y-1.5">
        <div className="flex items-center justify-between font-mono text-xs">
          <span className="text-muted-foreground uppercase tracking-wide text-[10px]">Held</span>
          <span className="tabular-nums">
            {(location.silverHeld / 1000).toFixed(1)}kg
          </span>
        </div>
        <Progress 
          value={utilizationPercent} 
          className="h-1"
        />
        <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
          <span>{utilizationPercent.toFixed(1)}% capacity</span>
          <span>
            Verified: {new Date(location.lastVerified).toLocaleDateString()}
          </span>
        </div>
      </div>
    </div>
  )
}

export function VaultStats({ 
  stats, 
  pricePerGram, 
  isLoading, 
  onRefresh 
}: VaultStatsProps) {
  const totalValueUsd = stats.totalSilverGrams * pricePerGram

  return (
    <Card id="vault" className="overflow-hidden bg-card shadow-soft-lg">
      <CardHeader className="border-b border-border/50">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                <Building2 className="h-4 w-4 text-primary" />
              </div>
              <span className="font-mono text-lg font-semibold">Vault Statistics</span>
            </CardTitle>
            <CardDescription className="mt-1 font-mono text-[10px] uppercase tracking-widest">
              Real-time reserves and TVL tracking
            </CardDescription>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={onRefresh}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* Key Metrics */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Total Value Locked */}
          <div className="rounded-lg border border-border/30 bg-muted/30 p-4 space-y-2">
            <div className="flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
              <TrendingUp className="h-3 w-3" />
              TVL
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums">
              ${(totalValueUsd / 1000000).toFixed(2)}M
            </div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              {stats.totalSilverGrams.toLocaleString()}g silver
            </div>
          </div>

          {/* Total Silver */}
          <div className="rounded-lg border border-border/30 bg-muted/30 p-4 space-y-2">
            <div className="flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
              <Coins className="h-3 w-3" />
              Physical Silver
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums">
              {stats.totalSilverOunces.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              troy ounces
            </div>
          </div>

          {/* Tokens Minted */}
          <div className="rounded-lg border border-border/30 bg-muted/30 p-4 space-y-2">
            <div className="flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
              <Coins className="h-3 w-3" />
              AGRC Supply
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums">
              {stats.tokensMinted > 0 
                ? stats.tokensMinted >= 1000 
                  ? `${(stats.tokensMinted / 1000).toFixed(1)}K`
                  : stats.tokensMinted.toLocaleString(undefined, { maximumFractionDigits: 2 })
                : '0'}
            </div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              of 250K max supply
            </div>
          </div>

          {/* Collateralization */}
          <div className="rounded-lg border border-border/30 bg-muted/30 p-4 space-y-2">
            <div className="flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
              <Shield className="h-3 w-3" />
              Backing
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums text-success">
              {(stats.collateralizationRatio * 100).toFixed(1)}%
            </div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Fully collateralized
            </div>
          </div>
        </div>

        {/* Vault Locations */}
        <div className="space-y-4">
          <h3 className="font-mono text-[10px] font-medium text-muted-foreground uppercase tracking-widest">
            Vault Locations
          </h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stats.vaultLocations.map((location) => (
              <VaultLocationCard key={location.id} location={location} />
            ))}
          </div>
        </div>

        {/* Audit Info */}
        <div className="rounded-lg border border-border/30 bg-muted/20 p-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="font-mono text-xs font-medium">Last Audit</p>
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                {stats.lastAuditDate} by {stats.auditor}
              </p>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              className="font-mono text-xs uppercase tracking-wide"
              asChild
            >
              <a 
                href="https://chain.link/proof-of-reserve" 
                target="_blank" 
                rel="noopener noreferrer"
              >
                View Report
              </a>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
