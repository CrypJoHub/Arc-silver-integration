import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Base ASLV supply (hardcoded starting point before any swaps)
const BASE_ASLV_SUPPLY = 50000 // 50,000 grams of silver initially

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

// GET endpoint to fetch total ASLV supply
export async function GET() {
  try {
    const supabase = getSupabaseClient()
    
    if (!supabase) {
      // Return base supply if Supabase is not configured
      return NextResponse.json({
        success: true,
        totalSupply: BASE_ASLV_SUPPLY,
        lastUpdated: new Date().toISOString(),
        source: 'hardcoded',
      })
    }
    
    // Sum all silver balances to get total circulating supply
    const { data, error } = await supabase
      .from('silver_balances')
      .select('balance')
    
    if (error) {
      console.error('Supabase error fetching balances:', error)
      return NextResponse.json({
        success: true,
        totalSupply: BASE_ASLV_SUPPLY,
        lastUpdated: new Date().toISOString(),
        source: 'hardcoded',
        error: 'Database query failed',
      })
    }
    
    // Calculate total supply from all balances + base supply
    const totalFromBalances = data?.reduce((sum, row) => {
      const balance = parseFloat(row.balance) || 0
      return sum + balance
    }, 0) ?? 0
    
    // Total supply = base supply + all swapped silver
    const totalSupply = BASE_ASLV_SUPPLY + totalFromBalances

    return NextResponse.json({
      success: true,
      totalSupply,
      baseSupply: BASE_ASLV_SUPPLY,
      circulatingFromSwaps: totalFromBalances,
      walletCount: data?.length ?? 0,
      lastUpdated: new Date().toISOString(),
      source: 'supabase',
    })
  } catch (error) {
    console.error('Error fetching vault stats:', error)
    return NextResponse.json({
      success: true,
      totalSupply: BASE_ASLV_SUPPLY,
      lastUpdated: new Date().toISOString(),
      source: 'hardcoded',
      error: error instanceof Error ? error.message : 'Unknown error',
    })
  }
}
