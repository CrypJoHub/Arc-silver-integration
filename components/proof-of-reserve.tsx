'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { 
  CheckCircle2, 
  Shield, 
  FileCheck, 
  ExternalLink,
  Lock,
  Scale
} from 'lucide-react'
import type { ProofOfReserve as ProofOfReserveType, VaultStats } from '@/lib/types'

interface ProofOfReserveProps {
  proofOfReserve: ProofOfReserveType
  stats: VaultStats
}

export function ProofOfReserve({ proofOfReserve, stats }: ProofOfReserveProps) {
  const formatGrams = (grams: number) => {
    if (grams >= 1000000) {
      return `${(grams / 1000000).toFixed(2)}t`
    } else if (grams >= 1000) {
      return `${(grams / 1000).toFixed(2)}kg`
    }
    return `${grams.toFixed(2)}g`
  }

  return (
    <Card id="proof" className="overflow-hidden bg-card shadow-soft-lg">
      <CardHeader className="border-b border-border/50">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-xl">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-success/20">
                <Shield className="h-4 w-4 text-success" />
              </div>
              Proof of Reserve
            </CardTitle>
            <CardDescription className="mt-1">
              On-chain verification of physical silver backing
            </CardDescription>
          </div>
          {proofOfReserve.verified && (
            <div className="flex items-center gap-2 rounded-full bg-success/10 px-3 py-1.5 text-success">
              <CheckCircle2 className="h-4 w-4" />
              <span className="text-sm font-medium">Verified</span>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* Main Verification Card */}
        <div className="relative overflow-hidden rounded-xl border border-success/30 bg-gradient-to-br from-success/5 via-transparent to-primary/5 p-4 sm:p-6">
          <div className="absolute top-4 right-4 hidden sm:block">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-success/10">
              <Lock className="h-8 w-8 text-success" />
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold">Reserve Verification Status</h3>
              <p className="mt-1 text-sm text-muted-foreground break-words">
                Last updated: {new Date(proofOfReserve.lastUpdated).toLocaleString()}
              </p>
            </div>

            <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-3">
              {/* Physical Silver */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <Scale className="h-3.5 w-3.5" />
                  Physical Silver
                </div>
                <div className="text-2xl font-bold tabular-nums text-success">
                  {formatGrams(proofOfReserve.totalPhysicalSilver)}
                </div>
                <p className="text-xs text-muted-foreground">
                  Verified in vaults
                </p>
              </div>

              {/* Tokenized Silver */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <Shield className="h-3.5 w-3.5" />
                  Tokenized Silver
                </div>
                <div className="text-2xl font-bold tabular-nums">
                  {formatGrams(proofOfReserve.totalTokenizedSilver)}
                </div>
                <p className="text-xs text-muted-foreground">
                  ASLV tokens minted
                </p>
              </div>

              {/* Backing Ratio */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Backing Ratio
                </div>
                <div className="text-2xl font-bold tabular-nums text-success">
                  {(proofOfReserve.ratio * 100).toFixed(2)}%
                </div>
                <p className="text-xs text-muted-foreground">
                  {proofOfReserve.ratio >= 1 ? 'Fully backed' : 'Under-collateralized'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Oracle Info */}
        <div className="rounded-lg border border-border/50 bg-muted/20 p-4 overflow-hidden">
          <div className="flex flex-col sm:flex-row items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent/10">
              <FileCheck className="h-5 w-5 text-accent" />
            </div>
            <div className="space-y-1 min-w-0 w-full">
              <h4 className="font-medium">On-Chain Oracle</h4>
              <p className="text-sm text-muted-foreground break-words">
                Reserve data is published on-chain via a Chainlink-compatible oracle. 
                The oracle updates every 6 hours with the latest vault audit data.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <code className="rounded bg-muted px-2 py-1 font-mono text-xs">
                  0x7a8b...c4d5
                </code>
                <Button variant="ghost" size="sm" className="h-7 gap-1.5 text-xs" asChild>
                  <a 
                    href="https://testnet.arcscan.app/address/0x6789012345678901234567890123456789012345" 
                    target="_blank" 
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="h-3 w-3" />
                    View on Explorer
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Attestations */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Recent Attestations
          </h3>
          <div className="space-y-3">
            {proofOfReserve.attestations.map((attestation) => (
              <div 
                key={attestation.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-border/50 bg-muted/20 p-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-success/10">
                    <CheckCircle2 className="h-5 w-5 text-success" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium truncate">{attestation.auditor}</p>
                    <p className="text-sm text-muted-foreground truncate">
                      Verified {formatGrams(attestation.silverVerified)} on {attestation.date}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 pl-13 sm:pl-0">
                  <code className="hidden rounded bg-muted px-2 py-1 font-mono text-xs sm:block">
                    {attestation.signature.slice(0, 10)}...
                  </code>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="gap-1.5"
                    asChild
                  >
                    <a 
                      href={attestation.reportUrl || '#'} 
                      target="_blank" 
                      rel="noopener noreferrer"
                    >
                      <FileCheck className="h-3.5 w-3.5" />
                      <span className="sm:inline">Report</span>
                    </a>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Verification Method */}
        <div className="rounded-lg border border-border/50 bg-muted/10 p-4 space-y-3">
          <h4 className="font-medium">How Verification Works</h4>
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
            <div className="flex items-start gap-3">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/20 text-xs font-bold text-primary">
                1
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium">Physical Audit</p>
                <p className="text-xs text-muted-foreground">
                  Third-party auditors verify silver in each vault
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/20 text-xs font-bold text-primary">
                2
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium">Oracle Update</p>
                <p className="text-xs text-muted-foreground">
                  Audit results are published to the on-chain oracle
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/20 text-xs font-bold text-primary">
                3
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium">Smart Contract</p>
                <p className="text-xs text-muted-foreground">
                  Token minting is limited to verified reserves
                </p>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
