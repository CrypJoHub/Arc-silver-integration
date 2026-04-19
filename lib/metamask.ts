// MetaMask integration with Arc Testnet auto-switch

export const ARC_TESTNET_CHAIN_ID = '0x4f6' // 1270 in hex
export const ARC_TESTNET_CHAIN_ID_DECIMAL = 1270

export const ARC_TESTNET_CONFIG = {
  chainId: ARC_TESTNET_CHAIN_ID,
  chainName: 'Arc Testnet',
  nativeCurrency: {
    name: 'USDC',
    symbol: 'USDC',
    decimals: 6,
  },
  rpcUrls: ['https://testnet-rpc.arc.io'],
  blockExplorerUrls: ['https://testnet.arcscan.io'],
}

export interface MetaMaskError {
  code: number
  message: string
}

declare global {
  interface Window {
    ethereum?: {
      isMetaMask?: boolean
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
      on: (event: string, callback: (...args: unknown[]) => void) => void
      removeListener: (event: string, callback: (...args: unknown[]) => void) => void
      selectedAddress: string | null
      chainId: string | null
    }
  }
}

export function isMetaMaskInstalled(): boolean {
  return typeof window !== 'undefined' && Boolean(window.ethereum?.isMetaMask)
}

export async function getMetaMaskChainId(): Promise<string | null> {
  if (!isMetaMaskInstalled()) return null
  try {
    const chainId = await window.ethereum!.request({ method: 'eth_chainId' })
    return chainId as string
  } catch {
    return null
  }
}

export async function getMetaMaskAccounts(): Promise<string[]> {
  if (!isMetaMaskInstalled()) return []
  try {
    const accounts = await window.ethereum!.request({ method: 'eth_accounts' })
    return accounts as string[]
  } catch {
    return []
  }
}

export async function connectMetaMask(): Promise<string[]> {
  if (!isMetaMaskInstalled()) {
    throw new Error('MetaMask is not installed')
  }
  
  try {
    const accounts = await window.ethereum!.request({
      method: 'eth_requestAccounts',
    })
    return accounts as string[]
  } catch (error) {
    const mmError = error as MetaMaskError
    if (mmError.code === 4001) {
      throw new Error('User rejected the connection request')
    }
    throw error
  }
}

export async function switchToArcTestnet(): Promise<boolean> {
  if (!isMetaMaskInstalled()) {
    throw new Error('MetaMask is not installed')
  }

  try {
    // Try to switch to Arc Testnet
    await window.ethereum!.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: ARC_TESTNET_CHAIN_ID }],
    })
    return true
  } catch (error) {
    const mmError = error as MetaMaskError
    // Chain not added - add it
    if (mmError.code === 4902) {
      try {
        await window.ethereum!.request({
          method: 'wallet_addEthereumChain',
          params: [ARC_TESTNET_CONFIG],
        })
        return true
      } catch (addError) {
        console.error('Failed to add Arc Testnet:', addError)
        throw addError
      }
    }
    // User rejected the switch
    if (mmError.code === 4001) {
      throw new Error('User rejected network switch')
    }
    throw error
  }
}

export async function getBalance(address: string): Promise<string> {
  if (!isMetaMaskInstalled()) return '0'
  
  try {
    const balance = await window.ethereum!.request({
      method: 'eth_getBalance',
      params: [address, 'latest'],
    })
    return balance as string
  } catch {
    return '0'
  }
}

export async function getTokenBalance(
  tokenAddress: string,
  walletAddress: string
): Promise<string> {
  if (!isMetaMaskInstalled()) return '0'

  // ERC20 balanceOf function signature
  const data = `0x70a08231000000000000000000000000${walletAddress.slice(2)}`

  try {
    const result = await window.ethereum!.request({
      method: 'eth_call',
      params: [
        {
          to: tokenAddress,
          data,
        },
        'latest',
      ],
    })
    return result as string
  } catch {
    return '0x0'
  }
}

export function formatBalance(balanceHex: string, decimals: number = 18): number {
  const balance = BigInt(balanceHex)
  const divisor = BigInt(10 ** decimals)
  const integerPart = balance / divisor
  const fractionalPart = balance % divisor
  
  // Convert to number with proper decimal places
  return Number(integerPart) + Number(fractionalPart) / Number(divisor)
}

export function subscribeToAccountChanges(
  callback: (accounts: string[]) => void
): () => void {
  if (!isMetaMaskInstalled()) return () => {}
  
  const handler = (accounts: unknown) => callback(accounts as string[])
  window.ethereum!.on('accountsChanged', handler)
  
  return () => {
    window.ethereum!.removeListener('accountsChanged', handler)
  }
}

export function subscribeToChainChanges(
  callback: (chainId: string) => void
): () => void {
  if (!isMetaMaskInstalled()) return () => {}
  
  const handler = (chainId: unknown) => callback(chainId as string)
  window.ethereum!.on('chainChanged', handler)
  
  return () => {
    window.ethereum!.removeListener('chainChanged', handler)
  }
}

export async function sendTransaction(params: {
  to: string
  value?: string
  data?: string
  from: string
}): Promise<string> {
  if (!isMetaMaskInstalled()) {
    throw new Error('MetaMask is not installed')
  }

  const txHash = await window.ethereum!.request({
    method: 'eth_sendTransaction',
    params: [params],
  })

  return txHash as string
}
