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
    <div className="rounded-lg border border-border/50 bg-muted/20 p-4 space-y-3">
      <div className="flex items-start justify-between">
        <div>
          <h4 className="font-medium text-sm">{location.name}</h4>
          <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
            <MapPin className="h-3 w-3" />
            <span>{location.city}, {location.country}</span>
          </div>
        </div>
        <Shield className="h-4 w-4 text-success" />
      </div>
      
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Silver Held</span>
          <span className="font-mono">
            {(location.silverHeld / 1000).toFixed(1)}kg
          </span>
        </div>
        <Progress 
          value={utilizationPercent} 
          className="h-1.5"
        />
        <div className="flex items-center justify-between text-[10px] text-muted-foreground">
          <span>{utilizationPercent.toFixed(1)}% capacity</span>
          <span>
            Last verified: {new Date(location.lastVerified).toLocaleDateString()}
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
    <Card id="vault" className="overflow-hidden border-border/50 bg-card/50 backdrop-blur">
      <CardHeader className="border-b border-border/50">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-xl">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/20">
                <Building2 className="h-4 w-4 text-primary" />
              </div>
              Vault Statistics
            </CardTitle>
            <CardDescription className="mt-1">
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
          <div className="rounded-lg border border-border/50 bg-gradient-to-br from-primary/5 to-transparent p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              <TrendingUp className="h-3.5 w-3.5" />
              Total Value Locked
            </div>
            <div className="text-2xl font-bold tabular-nums">
              ${(totalValueUsd / 1000000).toFixed(2)}M
            </div>
            <div className="text-xs text-muted-foreground">
              {stats.totalSilverGrams.toLocaleString()}g silver
            </div>
          </div>

          {/* Total Silver */}
          <div className="rounded-lg border border-border/50 bg-gradient-to-br from-accent/5 to-transparent p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              <Coins className="h-3.5 w-3.5" />
              Physical Silver
            </div>
            <div className="text-2xl font-bold tabular-nums">
              {stats.totalSilverOunces.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
            <div className="text-xs text-muted-foreground">
              troy ounces
            </div>
          </div>

          {/* Tokens Circulating */}
          <div className="rounded-lg border border-border/50 bg-gradient-to-br from-success/5 to-transparent p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              <Coins className="h-3.5 w-3.5" />
              ASLV Circulating
            </div>
            <div className="text-2xl font-bold tabular-nums">
              {(stats.tokensCirculating / 1000).toFixed(1)}K
            </div>
            <div className="text-xs text-muted-foreground">
              of {(stats.tokensMinted / 1000).toFixed(1)}K minted
            </div>
          </div>

          {/* Collateralization */}
          <div className="rounded-lg border border-border/50 bg-gradient-to-br from-primary/5 to-transparent p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              <Shield className="h-3.5 w-3.5" />
              Collateralization
            </div>
            <div className="text-2xl font-bold tabular-nums text-success">
              {(stats.collateralizationRatio * 100).toFixed(1)}%
            </div>
            <div className="text-xs text-muted-foreground">
              Fully backed
            </div>
          </div>
        </div>

        {/* Vault Locations */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Vault Locations
          </h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stats.vaultLocations.map((location) => (
              <VaultLocationCard key={location.id} location={location} />
            ))}
          </div>
        </div>

        {/* Audit Info */}
        <div className="rounded-lg border border-border/50 bg-muted/20 p-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium">Last Audit</p>
              <p className="text-xs text-muted-foreground">
                {stats.lastAuditDate} by {stats.auditor}
              </p>
            </div>
            <Button variant="outline" size="sm">
              View Report
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
