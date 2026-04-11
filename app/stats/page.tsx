'use client'

import { useVaultStats } from '@/hooks/use-vault-stats'
import { useSilverPrice } from '@/hooks/use-silver-price'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  ArrowLeft, 
  Building2, 
  Coins, 
  Shield, 
  TrendingUp,
  CheckCircle2,
  MapPin,
  FileCheck
} from 'lucide-react'
import { Progress } from '@/components/ui/progress'

export default function StatsPage() {
  const { stats, proofOfReserve, isLoading, refresh } = useVaultStats()
  const { price, pricePerGram } = useSilverPrice()

  const totalValueUsd = stats.totalSilverGrams * pricePerGram

  const formatGrams = (grams: number) => {
    if (grams >= 1000000) {
      return `${(grams / 1000000).toFixed(2)}t`
    } else if (grams >= 1000) {
      return `${(grams / 1000).toFixed(2)}kg`
    }
    return `${grams.toFixed(2)}g`
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/40 bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-lg font-semibold">Reserve Statistics</h1>
            <p className="text-xs text-muted-foreground">
              Detailed proof of reserve data
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* Overview Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-border/50 bg-card/50">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <TrendingUp className="h-4 w-4" />
                Total Value Locked
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">${(totalValueUsd / 1000000).toFixed(2)}M</p>
              <p className="text-xs text-muted-foreground">
                {stats.totalSilverGrams.toLocaleString()}g silver
              </p>
            </CardContent>
          </Card>

          <Card className="border-border/50 bg-card/50">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Coins className="h-4 w-4" />
                Physical Silver
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">
                {stats.totalSilverOunces.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </p>
              <p className="text-xs text-muted-foreground">troy ounces</p>
            </CardContent>
          </Card>

          <Card className="border-border/50 bg-card/50">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Coins className="h-4 w-4" />
                DSLV Circulating
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">
                {(stats.tokensCirculating / 1000).toFixed(1)}K
              </p>
              <p className="text-xs text-muted-foreground">
                of {(stats.tokensMinted / 1000).toFixed(1)}K minted
              </p>
            </CardContent>
          </Card>

          <Card className="border-border/50 bg-card/50">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Shield className="h-4 w-4" />
                Collateralization
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-success">
                {(stats.collateralizationRatio * 100).toFixed(1)}%
              </p>
              <p className="text-xs text-muted-foreground">Fully backed</p>
            </CardContent>
          </Card>
        </div>

        {/* Verification Status */}
        <Card className="border-success/30 bg-success/5">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success/10">
                <CheckCircle2 className="h-6 w-6 text-success" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-success">Reserves Verified</h2>
                <p className="text-sm text-muted-foreground">
                  Last updated: {new Date(proofOfReserve.lastUpdated).toLocaleString()}
                </p>
              </div>
              <div className="ml-auto text-right">
                <p className="text-2xl font-bold">{(proofOfReserve.ratio * 100).toFixed(2)}%</p>
                <p className="text-xs text-muted-foreground">Backing Ratio</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Vault Locations */}
        <Card className="border-border/50 bg-card/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Vault Locations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {stats.vaultLocations.map((vault) => (
              <div key={vault.id} className="rounded-lg border border-border/50 p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-medium">{vault.name}</h4>
                    <div className="flex items-center gap-1 mt-1 text-sm text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>{vault.city}, {vault.country}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{formatGrams(vault.silverHeld)}</p>
                    <p className="text-xs text-muted-foreground">silver held</p>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Capacity Utilization</span>
                    <span>{((vault.silverHeld / vault.capacity) * 100).toFixed(1)}%</span>
                  </div>
                  <Progress 
                    value={(vault.silverHeld / vault.capacity) * 100} 
                    className="h-2"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Last verified: {new Date(vault.lastVerified).toLocaleString()}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Attestations */}
        <Card className="border-border/50 bg-card/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileCheck className="h-5 w-5" />
              Audit Attestations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {proofOfReserve.attestations.map((att) => (
              <div key={att.id} className="flex items-center justify-between rounded-lg border border-border/50 p-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-success/10">
                    <CheckCircle2 className="h-5 w-5 text-success" />
                  </div>
                  <div>
                    <p className="font-medium">{att.auditor}</p>
                    <p className="text-sm text-muted-foreground">
                      Verified {formatGrams(att.silverVerified)} on {att.date}
                    </p>
                  </div>
                </div>
                <Button variant="outline" size="sm">
                  View Report
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
