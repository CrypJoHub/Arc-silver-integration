import { NextRequest, NextResponse } from 'next/server'
import { ARC_TESTNET } from '@/lib/contracts'
import { createClient } from '@supabase/supabase-js'

// Create Supabase client for API routes
function getSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  
  if (!supabaseUrl || !supabaseKey) {
    return null
  }
  
  return createClient(supabaseUrl, supabaseKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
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

// GET endpoint to fetch silver balance
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const address = searchParams.get('address')

  console.log('[v0] Swap GET - address param:', address)

  if (!address) {
    return NextResponse.json({ error: 'Address required' }, { status: 400 })
  }

  const normalizedAddress = address.toLowerCase()
  console.log('[v0] Swap GET - normalized address:', normalizedAddress)
  
  try {
    const supabase = getSupabaseClient()
    
    if (!supabase) {
      console.log('[v0] Swap GET - Supabase not configured')
      return NextResponse.json({
        success: true,
        address,
        silverBalance: 0,
      })
    }
    
    console.log('[v0] Swap GET - querying Supabase for:', normalizedAddress)
    const { data, error } = await supabase
      .from('silver_balances')
      .select('balance')
      .eq('wallet_address', normalizedAddress)
      .single()
    
    console.log('[v0] Swap GET - Supabase result:', { data, error })
    
    if (error && error.code !== 'PGRST116') {
      // PGRST116 is "no rows returned" - that's OK, balance is 0
      console.error('Supabase error:', error)
    }
    
    const silverBalance = data?.balance ? parseFloat(data.balance) : 0
    console.log('[v0] Swap GET - returning silverBalance:', silverBalance)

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
    const supabase = getSupabaseClient()
    
    if (!supabase) {
      // Return success but indicate balance not persisted
      return NextResponse.json({
        success: true,
        txHash,
        walletAddress,
        usdcAmount,
        silverAmount,
        pricePerGram,
        direction,
        newSilverBalance: silverAmount,
        warning: 'Database not configured - balance not persisted',
      })
    }
    
    // Get current balance
    const { data: existingData } = await supabase
      .from('silver_balances')
      .select('balance')
      .eq('wallet_address', normalizedAddress)
      .single()
    
    const currentBalance = existingData?.balance ? parseFloat(existingData.balance) : 0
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
    
    // Upsert the balance
    const { error: upsertError } = await supabase
      .from('silver_balances')
      .upsert({
        wallet_address: normalizedAddress,
        balance: newBalance,
      }, {
        onConflict: 'wallet_address',
      })
    
    if (upsertError) {
      console.error('Supabase upsert error:', upsertError)
      return NextResponse.json({
        success: false,
        error: 'Failed to update balance',
      }, { status: 500 })
    }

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
