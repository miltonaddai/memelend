export type ChainId = "robinhood" | "base" | "solana"
export type ChainFamily = "evm" | "solana"

export interface ChainConfig {
  id: ChainId
  /** Name used across the app's mock data ("Robinhood" | "Solana" | "Base") */
  appChain: "Robinhood" | "Solana" | "Base"
  label: string
  network: string
  family: ChainFamily
  /** EVM numeric chain id */
  chainId?: number
  /** Wallet Standard chain identifier, e.g. "solana:devnet" */
  standardChain?: string
  rpcUrl: string
  explorerUrl: string
  nativeCurrency: { name: string; symbol: string; decimals: number }
  badge: "lime" | "orange" | "default"
}

/** Simulated-wallet behaviours available in test mode. */
export type TestScenario = "success" | "reject" | "wrong-network" | "slow" | "sign-reject" | "locked"

export interface ConnectResult {
  address: string
  /** Current EVM chain of the provider (EVM wallets only) */
  evmChainId?: number
}

export interface WalletChangeEvent {
  accounts?: string[]
  evmChainId?: number
  disconnected?: boolean
}

export interface WalletAdapter {
  /** Stable id: EIP-6963 rdns, Wallet Standard name, or "sim:<name>" */
  id: string
  name: string
  icon?: string
  family: ChainFamily
  simulated: boolean
  /** True when the wallet was actually found in the browser (always true for simulated) */
  detected: boolean
  installUrl?: string
  connect(chain: ChainConfig, opts?: { silent?: boolean }): Promise<ConnectResult>
  disconnect(): Promise<void>
  /** EVM only: current chain id of the provider */
  getChainId?(): Promise<number>
  /** EVM only: ask the wallet to switch to (or add) the chain */
  switchChain?(chain: ChainConfig): Promise<void>
  /** Returns the signature as a hex string */
  signMessage(address: string, message: string): Promise<{ signature: string; publicKey?: Uint8Array; signatureBytes?: Uint8Array }>
  /** Native balance in base units (wei / lamports) */
  getBalance(address: string, chain: ChainConfig): Promise<bigint>
  onChange?(cb: (ev: WalletChangeEvent) => void): () => void
}

export interface Connection {
  chain: ChainId
  walletId: string
  walletName: string
  walletIcon?: string
  address: string
  simulated: boolean
  /** Chain the EVM provider is currently on (undefined for Solana) */
  evmChainId?: number
  connectedAt: number
}
