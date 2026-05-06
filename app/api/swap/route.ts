import { NextRequest, NextResponse } from 'next/server'
import { ARC_TESTNET, CONTRACT_ADDRESSES } from '@/lib/contracts'

// AGRC token has 18 decimals (standard ERC20)
const AGRC_DECIMALS = 18

// ERC20 balanceOf selector
const BALANCE_OF_SELECTOR = '0x70a08231'

// Encode address for contract call
const encodeAddress = (address: string): string => {
  return address.toLowerCase().replace('0x', '').padStart(64, '0')
}

// Fetch AGRC balance from blockchain
async function fetchOnChainBalance(walletAddress: string): Promise<number> {
  try {
    const callData = BALANCE_OF_SELECTOR + encodeAddress(walletAddress)
    
    const response = await fetch(ARC_TESTNET.rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_call',
        params: [{
          to: CONTRACT_ADDRESSES.arcSilver,
          data: callData,
        }, 'latest'],
      }),
    })
    
    const data = await response.json()
    
    if (data.result && data.result !== '0x') {
      const balance = parseInt(data.result, 16) / Math.pow(10, AGRC_DECIMALS)
      return balance
    }
    
    return 0
  } catch (error) {
    console.error('Error fetching on-chain balance:', error)
    return 0
  }
}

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

// GET endpoint to fetch silver balance from blockchain
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const address = searchParams.get('address')

  if (!address) {
    return NextResponse.json({ error: 'Address required' }, { status: 400 })
  }

  try {
    // Fetch balance directly from AGRC contract on Arc Testnet
    const silverBalance = await fetchOnChainBalance(address)

    return NextResponse.json({
      success: true,
      address,
      silverBalance,
    })
  } catch (error) {
    console.error('Error fetching silver balance:', error)
    return NextResponse.json({
      success: true,
      address,
      silverBalance: 0,
    })
  }
}

// POST endpoint to verify swap transaction
// All balance changes happen on-chain via SilverSwap atomic swap contract
// This endpoint just verifies the transaction was successful
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { txHash, walletAddress, usdcAmount, silverAmount, pricePerGram, direction = 'buy', apiOnly = false } = body

    if (!txHash || !walletAddress || !usdcAmount || !silverAmount) {
      return NextResponse.json({ 
        success: false, 
        error: 'Missing required fields' 
      }, { status: 400 })
    }

    // For API-only mode (Privy users without embedded wallet), we can't do on-chain swaps
    // Return error indicating they need a proper wallet
    if (apiOnly) {
      return NextResponse.json({ 
        success: false, 
        error: 'On-chain wallet required for swaps. Please use MetaMask or enable Privy embedded wallet.' 
      }, { status: 400 })
    }

    // Verify the transaction on Arc Testnet
    const isValid = await verifyArcTransaction(txHash, walletAddress)
    
    if (!isValid) {
      return NextResponse.json({ 
        success: false, 
        error: 'Transaction verification failed. Please wait for confirmation and try again.' 
      }, { status: 400 })
    }

    // Fetch new balance from blockchain after swap
    const newSilverBalance = await fetchOnChainBalance(walletAddress)

    return NextResponse.json({
      success: true,
      txHash,
      walletAddress,
      usdcAmount,
      silverAmount,
      pricePerGram,
      direction,
      newSilverBalance,
      message: direction === 'buy' 
        ? 'AGRC tokens minted successfully via atomic swap' 
        : 'AGRC tokens burned and USDC returned via atomic swap',
    })
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Swap verification failed',
    }, { status: 500 })
  }
}
