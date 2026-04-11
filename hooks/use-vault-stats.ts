'use client'

import { useState, useEffect, useCallback } from 'react'
import type { VaultStats, ProofOfReserve, VaultLocation } from '@/lib/types'

// Simulated vault data for demo
// In production, this would connect to an on-chain oracle or API

const MOCK_VAULT_LOCATIONS: VaultLocation[] = [
  {
    id: 'vault_1',
    name: 'Fort Knox Reserve',
    city: 'Fort Knox',
    country: 'United States',
    silverHeld: 125000,
    capacity: 200000,
    lastVerified: '2026-04-10T14:30:00Z',
  },
  {
    id: 'vault_2',
    name: 'Zurich Secure Vault',
    city: 'Zurich',
    country: 'Switzerland',
    silverHeld: 85000,
    capacity: 150000,
    lastVerified: '2026-04-10T12:00:00Z',
  },
  {
    id: 'vault_3',
    name: 'Singapore Bullion Centre',
    city: 'Singapore',
    country: 'Singapore',
    silverHeld: 45000,
    capacity: 100000,
    lastVerified: '2026-04-10T08:00:00Z',
  },
]

export function useVaultStats() {
  const [stats, setStats] = useState<VaultStats>({
    totalSilverOunces: 0,
    totalSilverGrams: 0,
    tokensMinted: 0,
    tokensCirculating: 0,
    collateralizationRatio: 1,
    lastAuditDate: '',
    auditor: '',
    vaultLocations: [],
  })
  
  const [proofOfReserve, setProofOfReserve] = useState<ProofOfReserve>({
    verified: true,
    totalPhysicalSilver: 0,
    totalTokenizedSilver: 0,
    ratio: 1,
    lastUpdated: '',
    attestations: [],
  })

  const [isLoading, setIsLoading] = useState(true)

  const fetchVaultStats = useCallback(async () => {
    setIsLoading(true)
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500))
    
    const totalSilverGrams = MOCK_VAULT_LOCATIONS.reduce(
      (sum, vault) => sum + vault.silverHeld, 0
    )
    const totalSilverOunces = totalSilverGrams / 31.1035
    const tokensMinted = totalSilverGrams * 0.98 // 98% of silver is tokenized
    const tokensCirculating = tokensMinted * 0.85 // 85% are in circulation

    setStats({
      totalSilverOunces,
      totalSilverGrams,
      tokensMinted,
      tokensCirculating,
      collateralizationRatio: totalSilverGrams / tokensMinted,
      lastAuditDate: '2026-04-01',
      auditor: 'Deloitte',
      vaultLocations: MOCK_VAULT_LOCATIONS,
    })

    setProofOfReserve({
      verified: true,
      totalPhysicalSilver: totalSilverGrams,
      totalTokenizedSilver: tokensMinted,
      ratio: totalSilverGrams / tokensMinted,
      lastUpdated: new Date().toISOString(),
      attestations: [
        {
          id: 'att_1',
          auditor: 'Deloitte',
          date: '2026-04-01',
          silverVerified: totalSilverGrams,
          signature: '0x7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b',
          documentUrl: '/reports/audit-2026-04.pdf',
        },
        {
          id: 'att_2',
          auditor: 'Ernst & Young',
          date: '2026-03-01',
          silverVerified: totalSilverGrams * 0.98,
          signature: '0x1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b',
          documentUrl: '/reports/audit-2026-03.pdf',
        },
      ],
    })

    setIsLoading(false)
  }, [])

  useEffect(() => {
    fetchVaultStats()
    
    // Refresh every 30 seconds
    const interval = setInterval(fetchVaultStats, 30000)
    return () => clearInterval(interval)
  }, [fetchVaultStats])

  return {
    stats,
    proofOfReserve,
    isLoading,
    refresh: fetchVaultStats,
  }
}
