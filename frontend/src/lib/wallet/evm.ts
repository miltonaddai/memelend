import type { ChainConfig, WalletAdapter, WalletChangeEvent } from "./types"
import { rpc, utf8ToHex } from "./encoding"

/** EIP-1193 provider */
export interface Eip1193Provider {
  request(args: { method: string; params?: unknown[] | object }): Promise<unknown>
  on?(event: string, listener: (...args: any[]) => void): void
  removeListener?(event: string, listener: (...args: any[]) => void): void
  isMetaMask?: boolean
  isCoinbaseWallet?: boolean
  isRabby?: boolean
}

/** EIP-6963 provider info */
export interface Eip6963Info {
  uuid: string
  name: string
  icon: string
  rdns: string
}

const toHexChain = (id: number) => "0x" + id.toString(16)

export class WalletError extends Error {
  code?: number
  constructor(message: string, code?: number) {
    super(message)
    this.code = code
  }
}

export function normalizeError(e: unknown): WalletError {
  if (e instanceof WalletError) return e
  const err = e as { code?: number; message?: string }
  if (err?.code === 4001) return new WalletError("Request rejected in wallet", 4001)
  if (err?.code === -32002) return new WalletError("A request is already pending — open your wallet", -32002)
  return new WalletError(err?.message ?? String(e), err?.code)
}

export function createEvmAdapter(
  provider: Eip1193Provider,
  info: { id: string; name: string; icon?: string }
): WalletAdapter {
  return {
    id: info.id,
    name: info.name,
    icon: info.icon,
    family: "evm",
    simulated: false,
    detected: true,

    async connect(_chain, opts) {
      try {
        const method = opts?.silent ? "eth_accounts" : "eth_requestAccounts"
        const accounts = (await provider.request({ method })) as string[]
        if (!accounts?.length) throw new WalletError(opts?.silent ? "Wallet not authorised" : "No accounts returned")
        const evmChainId = parseInt((await provider.request({ method: "eth_chainId" })) as string, 16)
        return { address: accounts[0], evmChainId }
      } catch (e) {
        throw normalizeError(e)
      }
    },

    async disconnect() {
      // EIP-2255 revoke — supported by MetaMask & others; harmless if not.
      try {
        await provider.request({ method: "wallet_revokePermissions", params: [{ eth_accounts: {} }] })
      } catch {
        /* not supported: the dapp simply forgets the connection */
      }
    },

    async getChainId() {
      return parseInt((await provider.request({ method: "eth_chainId" })) as string, 16)
    },

    async switchChain(chain: ChainConfig) {
      if (!chain.chainId) throw new WalletError(`${chain.label} is not an EVM chain`)
      const chainId = toHexChain(chain.chainId)
      try {
        await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId }] })
      } catch (e) {
        const err = e as { code?: number; data?: { originalError?: { code?: number } } }
        const code = err?.code ?? err?.data?.originalError?.code
        if (code !== 4902 && code !== -32603) throw normalizeError(e)
        try {
          await provider.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId,
                chainName: `${chain.label} ${chain.network}`,
                nativeCurrency: chain.nativeCurrency,
                rpcUrls: [chain.rpcUrl],
                blockExplorerUrls: [chain.explorerUrl],
              },
            ],
          })
        } catch (e2) {
          throw normalizeError(e2)
        }
      }
    },

    async signMessage(address, message) {
      try {
        const signature = (await provider.request({ method: "personal_sign", params: [utf8ToHex(message), address] })) as string
        return { signature }
      } catch (e) {
        throw normalizeError(e)
      }
    },

    async getBalance(address, chain) {
      // Prefer the public RPC so we don't need the wallet to be on this chain.
      try {
        return BigInt(await rpc<string>(chain.rpcUrl, "eth_getBalance", [address, "latest"]))
      } catch (rpcErr) {
        const current = parseInt((await provider.request({ method: "eth_chainId" })) as string, 16)
        if (current !== chain.chainId) throw rpcErr
        return BigInt((await provider.request({ method: "eth_getBalance", params: [address, "latest"] })) as string)
      }
    },

    onChange(cb: (ev: WalletChangeEvent) => void) {
      const onAccounts = (accounts: string[]) => cb(accounts.length ? { accounts } : { disconnected: true })
      const onChain = (hex: string) => cb({ evmChainId: parseInt(hex, 16) })
      const onDisconnect = () => cb({ disconnected: true })
      provider.on?.("accountsChanged", onAccounts)
      provider.on?.("chainChanged", onChain)
      provider.on?.("disconnect", onDisconnect)
      return () => {
        provider.removeListener?.("accountsChanged", onAccounts)
        provider.removeListener?.("chainChanged", onChain)
        provider.removeListener?.("disconnect", onDisconnect)
      }
    },
  }
}

/** Guess a name for a legacy window.ethereum provider. */
export function legacyEvmName(p: Eip1193Provider) {
  if (p.isRabby) return "Rabby"
  if (p.isCoinbaseWallet) return "Coinbase Wallet"
  if (p.isMetaMask) return "MetaMask"
  return "Browser wallet"
}
