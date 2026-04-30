import { NextRequest, NextResponse } from 'next/server'
import { ARC_TESTNET } from '@/lib/contracts'

// In-memory silver balance tracking (in production, use a database)
// Maps Arc address to silver balance in grams
const silverBalances = new Map<string, number>()

// Verify a transaction on Arc Testnet
async function verifyArcTransaction(txHash: string, expectedFrom: string): Promise<boolean> {
  try {
    const response = await fetch(ARC_TESTNET.rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'eth_getTransactionReceipt',
        params: [txHash],
        id: 1,
      }),
    })

    const data = await response.json()
    
    if (!data.result) {
      return false // Transaction not found or not confirmed
    }

    const receipt = data.result
    
    // Check if transaction was successful
    if (receipt.status !== '0x1') {
      return false
    }

    // Verify sender matches
    if (receipt.from.toLowerCase() !== expectedFrom.toLowerCase()) {
      return false
    }

    return true
  } catch {
    return false
  }
}

// GET endpoint to fetch silver balance
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const address = searchParams.get('address')

  if (!address) {
    return NextResponse.json({ error: 'Address required' }, { status: 400 })
  }

  const normalizedAddress = address.toLowerCase()
  const silverBalance = silverBalances.get(normalizedAddress) || 0

  return NextResponse.json({
    success: true,
    address,
    silverBalance,
  })
}

// POST endpoint to process swap (buy or sell silver)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { txHash, walletAddress, usdcAmount, silverAmount, pricePerGram, direction = 'buy' } = body

    if (!txHash || !walletAddress || !usdcAmount || !silverAmount) {
      return NextResponse.json({ 
        success: false, 
        error: 'Missing required fields' 
      }, { status: 400 })
    }

    // Verify the transaction on Arc Testnet
    const isValid = await verifyArcTransaction(txHash, walletAddress)
    
    if (!isValid) {
      return NextResponse.json({ 
        success: false, 
        error: 'Transaction verification failed' 
      }, { status: 400 })
    }

    const normalizedAddress = walletAddress.toLowerCase()
    const currentBalance = silverBalances.get(normalizedAddress) || 0
    let newBalance: number

    if (direction === 'buy') {
      // Buy silver with USDC - credit silver balance
      newBalance = currentBalance + silverAmount
    } else {
      // Sell silver for USDC - deduct silver balance
      if (currentBalance < silverAmount) {
        return NextResponse.json({ 
          success: false, 
          error: `Insufficient silver balance. Have ${currentBalance.toFixed(4)}g, need ${silverAmount.toFixed(4)}g` 
        }, { status: 400 })
      }
      newBalance = currentBalance - silverAmount
    }
    
    silverBalances.set(normalizedAddress, newBalance)

    return NextResponse.json({
      success: true,
      txHash,
      walletAddress,
      usdcAmount,
      silverAmount,
      pricePerGram,
      direction,
      newSilverBalance: newBalance,
    })
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Swap processing failed',
    }, { status: 500 })
  }
}
