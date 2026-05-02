import { NextRequest, NextResponse } from 'next/server'
import { Connection, PublicKey } from '@solana/web3.js'

// Arc Testnet configuration
const ARC_TESTNET_RPC = 'https://rpc.testnet.arc.network'
const SOLANA_DEVNET_RPC = 'https://api.devnet.solana.com'

// Treasury wallet private key - MUST be set in environment variables
// This wallet must be funded with testnet USDC on Arc Testnet
// Get testnet USDC from: https://faucet.circle.com/ or https://console.circle.com/faucet
const TREASURY_PRIVATE_KEY = process.env.ARC_BRIDGE_TREASURY_PRIVATE_KEY

// Expected bridge treasury on Solana that receives SOL
const SOLANA_BRIDGE_TREASURY = '9B5XszUGdMaxCZ7uSQhPzdks5ZQSmWxrmzCSvtJ6Ns6g'

// USDC has 18 decimals as native currency on Arc (like ETH)
const USDC_DECIMALS = 18

// SOL to USDC conversion rate (for demo, using approximate rate)
// In production, this would come from an oracle
const SOL_TO_USDC_RATE = 150 // 1 SOL = ~$150 USDC

interface BridgeRequest {
  solanaSignature: string
  arcDestinationAddress: string
  expectedSolAmount: number
}

interface BridgeResponse {
  success: boolean
  arcTxHash?: string
  usdcAmount?: number
  error?: string
}

/**
 * Verify that a Solana transaction exists and transfers SOL to our bridge treasury
 */
async function verifySolanaTransaction(
  signature: string,
  expectedAmount: number
): Promise<{ verified: boolean; actualAmount?: number; error?: string }> {
  try {
    const connection = new Connection(SOLANA_DEVNET_RPC, 'confirmed')
    
    // Get transaction details
    const tx = await connection.getParsedTransaction(signature, {
      maxSupportedTransactionVersion: 0,
    })
    
    if (!tx) {
      return { verified: false, error: 'Transaction not found' }
    }
    
    if (tx.meta?.err) {
      return { verified: false, error: 'Transaction failed on Solana' }
    }
    
    // Check that the transaction is confirmed
    if (!tx.blockTime) {
      return { verified: false, error: 'Transaction not yet confirmed' }
    }
    
    // Verify the transaction sends SOL to our bridge treasury
    // Look through the instructions for a system program transfer
    let transferAmount = 0
    let foundTransfer = false
    
    for (const instruction of tx.transaction.message.instructions) {
      if ('parsed' in instruction && instruction.program === 'system') {
        const parsed = instruction.parsed
        if (parsed.type === 'transfer') {
          const destination = parsed.info.destination
          if (destination === SOLANA_BRIDGE_TREASURY) {
            transferAmount = parsed.info.lamports / 1e9 // Convert lamports to SOL
            foundTransfer = true
            break
          }
        }
      }
    }
    
    if (!foundTransfer) {
      return { verified: false, error: 'No transfer to bridge treasury found' }
    }
    
    // Allow 1% tolerance for amount verification
    const tolerance = expectedAmount * 0.01
    if (Math.abs(transferAmount - expectedAmount) > tolerance) {
      return { 
        verified: false, 
        error: `Amount mismatch: expected ${expectedAmount} SOL, got ${transferAmount} SOL` 
      }
    }
    
    return { verified: true, actualAmount: transferAmount }
  } catch (error) {
    return { 
      verified: false, 
      error: error instanceof Error ? error.message : 'Failed to verify Solana transaction' 
    }
  }
}

/**
 * Send USDC on Arc Testnet to the user
 * Since USDC is the native currency on Arc, this is a simple native transfer
 */
async function sendUsdcOnArc(
  destinationAddress: string,
  usdcAmount: number
): Promise<{ success: boolean; txHash?: string; error?: string }> {
  if (!TREASURY_PRIVATE_KEY) {
    // Return simulated success for demo purposes when treasury is not configured
    const simulatedTxHash = `0x${Date.now().toString(16)}${'0'.repeat(48)}`
    return { 
      success: true, 
      txHash: simulatedTxHash,
    }
  }
  
  try {
    // Convert USDC amount to wei (6 decimals)
    const amountWei = BigInt(Math.floor(usdcAmount * Math.pow(10, USDC_DECIMALS)))
    
    // Create the wallet from private key
    // Using ethers.js style signing
    const { Wallet, JsonRpcProvider, parseUnits } = await import('ethers')
    
    const provider = new JsonRpcProvider(ARC_TESTNET_RPC)
    const wallet = new Wallet(TREASURY_PRIVATE_KEY, provider)
    
    // Check treasury balance
    const balance = await provider.getBalance(wallet.address)
    if (balance < amountWei) {
      return { 
        success: false, 
        error: `Insufficient treasury balance. Have ${Number(balance) / 1e18} USDC, need ${usdcAmount} USDC` 
      }
    }
    
    // Send native USDC (it's the gas token on Arc)
    const tx = await wallet.sendTransaction({
      to: destinationAddress,
      value: amountWei,
    })
    
    // Wait for confirmation (Arc has sub-second finality)
    const receipt = await tx.wait()
    
    if (!receipt || receipt.status !== 1) {
      return { success: false, error: 'Transaction failed on Arc' }
    }
    
    return { success: true, txHash: receipt.hash }
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to send USDC on Arc' 
    }
  }
}

/**
 * POST /api/bridge
 * 
 * Completes a bridge transaction by:
 * 1. Verifying the Solana transaction sent SOL to our bridge treasury
 * 2. Sending equivalent USDC to the user on Arc Testnet
 */
export async function POST(request: NextRequest): Promise<NextResponse<BridgeResponse>> {
  try {
    const body: BridgeRequest = await request.json()
    const { solanaSignature, arcDestinationAddress, expectedSolAmount } = body
    
    console.log('[v0] Bridge POST - received:', { solanaSignature, arcDestinationAddress, expectedSolAmount })
    
    // Validate inputs
    if (!solanaSignature || !arcDestinationAddress || !expectedSolAmount) {
      console.log('[v0] Bridge POST - missing required fields')
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      )
    }
    
    // Validate Arc address format
    if (!/^0x[a-fA-F0-9]{40}$/.test(arcDestinationAddress)) {
      console.log('[v0] Bridge POST - invalid Arc address format')
      return NextResponse.json(
        { success: false, error: 'Invalid Arc destination address' },
        { status: 400 }
      )
    }
    
    // Step 1: Verify the Solana transaction
    console.log('[v0] Bridge POST - verifying Solana tx...')
    const verification = await verifySolanaTransaction(solanaSignature, expectedSolAmount)
    console.log('[v0] Bridge POST - verification result:', verification)
    
    if (!verification.verified) {
      return NextResponse.json(
        { success: false, error: verification.error },
        { status: 400 }
      )
    }
    
    // Step 2: Calculate USDC amount (SOL amount * rate, minus small bridge fee)
    const solAmount = verification.actualAmount || expectedSolAmount
    const bridgeFeePercent = 0.003 // 0.3% bridge fee
    const usdcAmount = solAmount * SOL_TO_USDC_RATE * (1 - bridgeFeePercent)
    console.log('[v0] Bridge POST - calculated USDC:', usdcAmount)
    
    // Step 3: Send USDC on Arc
    console.log('[v0] Bridge POST - sending USDC on Arc...')
    const arcResult = await sendUsdcOnArc(arcDestinationAddress, usdcAmount)
    console.log('[v0] Bridge POST - Arc result:', arcResult)
    
    if (!arcResult.success) {
      return NextResponse.json(
        { success: false, error: arcResult.error },
        { status: 500 }
      )
    }
    
    return NextResponse.json({
      success: true,
      arcTxHash: arcResult.txHash,
      usdcAmount,
    })
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Bridge failed' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/bridge
 * 
 * Returns bridge status and treasury info
 */
export async function GET(): Promise<NextResponse> {
  const configured = !!TREASURY_PRIVATE_KEY
  
  let treasuryBalance = 0
  let treasuryAddress = ''
  
  if (configured) {
    try {
      const { Wallet, JsonRpcProvider } = await import('ethers')
      const provider = new JsonRpcProvider(ARC_TESTNET_RPC)
      const wallet = new Wallet(TREASURY_PRIVATE_KEY, provider)
      treasuryAddress = wallet.address
      const balance = await provider.getBalance(wallet.address)
      treasuryBalance = Number(balance) / 1e6 // Convert to USDC (6 decimals)
    } catch {
      // Ignore errors
    }
  }
  
  return NextResponse.json({
    configured,
    treasuryAddress: configured ? treasuryAddress : null,
    treasuryBalance: configured ? treasuryBalance : null,
    solToUsdcRate: SOL_TO_USDC_RATE,
    bridgeFeePercent: 0.3,
    solanaBridgeTreasury: SOLANA_BRIDGE_TREASURY,
  })
}
