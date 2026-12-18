import type { ChainConfig, ChainId } from "./types"

const env = import.meta.env

/**
 * Networks the app connects to. Defaults are the public testnets; override any RPC
 * with VITE_ROBINHOOD_RPC_URL / VITE_BASE_RPC_URL / VITE_SOLANA_RPC_URL.
 */
export const CHAINS: Record<ChainId, ChainConfig> = {
  robinhood: {
    id: "robinhood",
    appChain: "Robinhood",
    label: "Robinhood Chain",
    network: "Testnet",
    family: "evm",
    chainId: 46630,
    rpcUrl: env.VITE_ROBINHOOD_RPC_URL ?? "https://rpc.testnet.chain.robinhood.com",
    explorerUrl: "https://explorer.testnet.chain.robinhood.com",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    badge: "lime",
  },
  solana: {
    id: "solana",
    appChain: "Solana",
    label: "Solana",
    network: "Devnet",
    family: "solana",
    standardChain: "solana:devnet",
    rpcUrl: env.VITE_SOLANA_RPC_URL ?? "https://api.devnet.solana.com",
    explorerUrl: "https://explorer.solana.com",
    nativeCurrency: { name: "Solana", symbol: "SOL", decimals: 9 },
    badge: "orange",
  },
  base: {
    id: "base",
    appChain: "Base",
    label: "Base",
    network: "Sepolia",
    family: "evm",
    chainId: 84532,
    rpcUrl: env.VITE_BASE_RPC_URL ?? "https://sepolia.base.org",
    explorerUrl: "https://sepolia.basescan.org",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    badge: "default",
  },
}

export const CHAIN_ORDER: ChainId[] = ["robinhood", "solana", "base"]

export function chainFromApp(appChain: ChainConfig["appChain"]): ChainConfig {
  return CHAIN_ORDER.map((id) => CHAINS[id]).find((c) => c.appChain === appChain)!
}

export function explorerAddressUrl(chain: ChainConfig, address: string) {
  if (chain.family === "solana") return `${chain.explorerUrl}/address/${address}?cluster=devnet`
  return `${chain.explorerUrl}/address/${address}`
}

export function evmChainName(id?: number) {
  if (id === undefined) return "unknown"
  const match = CHAIN_ORDER.map((c) => CHAINS[c]).find((c) => c.chainId === id)
  if (match) return `${match.label} ${match.network}`
  const known: Record<number, string> = { 1: "Ethereum", 8453: "Base mainnet", 11155111: "Sepolia", 42161: "Arbitrum One", 10: "Optimism", 137: "Polygon" }
  return known[id] ?? `chain ${id}`
}
