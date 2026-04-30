import { NextRequest, NextResponse } from 'next/server'
import { ARC_TESTNET } from '@/lib/contracts'

// Fetch native USDC balance from Arc Testnet RPC directly
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const address = searchParams.get('address')

  if (!address) {
    return NextResponse.json({ error: 'Address required' }, { status: 400 })
  }

  // Validate address format
  if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
    return NextResponse.json({ error: 'Invalid address format' }, { status: 400 })
  }

  try {
    // Fetch native USDC balance directly from Arc Testnet RPC
    // Use cache: 'no-store' to always get fresh balance
    const response = await fetch(ARC_TESTNET.rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'eth_getBalance',
        params: [address, 'latest'],
        id: Date.now(), // Unique ID to prevent any caching
      }),
      cache: 'no-store',
    })

    if (!response.ok) {
      throw new Error(`RPC request failed: ${response.status}`)
    }

    const data = await response.json()
    
    if (data.error) {
      throw new Error(data.error.message || 'RPC error')
    }

    // Parse the hex balance - USDC uses 18 decimals as native gas on Arc
    const balanceHex = data.result || '0x0'
    
    // Handle edge cases in balance parsing
    let balanceWei: bigint
    try {
      balanceWei = BigInt(balanceHex)
    } catch {
      balanceWei = BigInt(0)
    }
    
    // Arc uses 18 decimals for native USDC (like ETH)
    const balanceUsdc = Number(balanceWei) / 1e18

    return NextResponse.json({
      success: true,
      address,
      balanceWei: balanceWei.toString(),
      balanceUsdc,
      network: 'Arc Testnet',
      chainId: ARC_TESTNET.chainId,
    }, {
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      }
    })
  } catch (error) {
    console.error('Arc balance fetch error:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch balance',
      balanceUsdc: 0,
    }, { 
      status: 500,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      }
    })
  }
}
