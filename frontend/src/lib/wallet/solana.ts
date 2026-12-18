import type { ChainConfig, WalletAdapter, WalletChangeEvent } from "./types"
import { WalletError, normalizeError } from "./evm"
import { base58Decode, rpc, toHex } from "./encoding"

/* ---------- Minimal Wallet Standard types (https://github.com/wallet-standard) ---------- */
export interface StdAccount {
  address: string
  publicKey: Uint8Array
  chains: readonly string[]
  features: readonly string[]
}
export interface StdWallet {
  name: string
  icon: string
  version: string
  chains: readonly string[]
  accounts: readonly StdAccount[]
  features: Record<string, any>
}

/* ---------- Legacy injected provider (window.phantom.solana, window.solflare, …) ---------- */
export interface LegacySolanaProvider {
  isPhantom?: boolean
  isSolflare?: boolean
  isBackpack?: boolean
  publicKey?: { toBytes?(): Uint8Array; toString(): string } | null
  connect(opts?: { onlyIfTrusted?: boolean }): Promise<{ publicKey: { toString(): string; toBytes?(): Uint8Array } } | void>
  disconnect(): Promise<void>
  signMessage(message: Uint8Array, encoding?: string): Promise<{ signature: Uint8Array } | Uint8Array>
  on?(event: string, cb: (...args: any[]) => void): void
  off?(event: string, cb: (...args: any[]) => void): void
  removeListener?(event: string, cb: (...args: any[]) => void): void
}

async function solBalance(address: string, chain: ChainConfig) {
  const res = await rpc<{ value: number }>(chain.rpcUrl, "getBalance", [address, { commitment: "confirmed" }])
  return BigInt(res.value)
}

export function isSolanaStandardWallet(w: StdWallet) {
  return w.chains.some((c) => c.startsWith("solana:")) && !!w.features["standard:connect"]
}

export function createStandardSolanaAdapter(wallet: StdWallet): WalletAdapter {
  const findAccount = (address: string) => wallet.accounts.find((a) => a.address === address)
  return {
    id: `std:${wallet.name}`,
    name: wallet.name,
    icon: wallet.icon,
    family: "solana",
    simulated: false,
    detected: true,

    async connect(_chain, opts) {
      try {
        const { accounts } = await wallet.features["standard:connect"].connect({ silent: !!opts?.silent })
        const list: readonly StdAccount[] = accounts?.length ? accounts : wallet.accounts
        if (!list.length) throw new WalletError(opts?.silent ? "Wallet not authorised" : "No accounts returned")
        return { address: list[0].address }
      } catch (e) {
        throw normalizeError(e)
      }
    },

    async disconnect() {
      await wallet.features["standard:disconnect"]?.disconnect()
    },

    async signMessage(address, message) {
      const feature = wallet.features["solana:signMessage"]
      if (!feature) throw new WalletError(`${wallet.name} does not support message signing`)
      const account = findAccount(address)
      if (!account) throw new WalletError("Account is not connected")
      try {
        const [out] = await feature.signMessage({ account, message: new TextEncoder().encode(message) })
        const sig = out.signature as Uint8Array
        return { signature: toHex(sig), signatureBytes: sig, publicKey: account.publicKey }
      } catch (e) {
        throw normalizeError(e)
      }
    },

    getBalance: solBalance,

    onChange(cb: (ev: WalletChangeEvent) => void) {
      const events = wallet.features["standard:events"]
      if (!events) return () => {}
      return events.on("change", (props: { accounts?: readonly StdAccount[] }) => {
        if (!props.accounts) return
        cb(props.accounts.length ? { accounts: props.accounts.map((a) => a.address) } : { disconnected: true })
      })
    },
  }
}

export function createLegacySolanaAdapter(provider: LegacySolanaProvider, id: string, name: string): WalletAdapter {
  const pubkeyOf = (res: unknown): string | undefined => {
    const pk = (res as { publicKey?: { toString(): string } })?.publicKey ?? provider.publicKey
    return pk?.toString()
  }
  return {
    id,
    name,
    family: "solana",
    simulated: false,
    detected: true,

    async connect(_chain, opts) {
      try {
        const res = await provider.connect(opts?.silent ? { onlyIfTrusted: true } : undefined)
        const address = pubkeyOf(res)
        if (!address) throw new WalletError("No public key returned")
        return { address }
      } catch (e) {
        throw normalizeError(e)
      }
    },

    async disconnect() {
      await provider.disconnect()
    },

    async signMessage(address, message) {
      try {
        const out = await provider.signMessage(new TextEncoder().encode(message), "utf8")
        const sig = out instanceof Uint8Array ? out : out.signature
        return { signature: toHex(sig), signatureBytes: sig, publicKey: base58Decode(address) }
      } catch (e) {
        throw normalizeError(e)
      }
    },

    getBalance: solBalance,

    onChange(cb) {
      const onAccount = (pk: { toString(): string } | null) => cb(pk ? { accounts: [pk.toString()] } : { disconnected: true })
      const onDisconnect = () => cb({ disconnected: true })
      provider.on?.("accountChanged", onAccount)
      provider.on?.("disconnect", onDisconnect)
      return () => {
        const off = provider.off ?? provider.removeListener
        off?.call(provider, "accountChanged", onAccount)
        off?.call(provider, "disconnect", onDisconnect)
      }
    },
  }
}

/** Verify an ed25519 signature with WebCrypto. Returns null if the browser lacks Ed25519 support. */
export async function verifyEd25519(publicKey: Uint8Array, message: string, signature: Uint8Array): Promise<boolean | null> {
  try {
    const key = await crypto.subtle.importKey("raw", publicKey as BufferSource, { name: "Ed25519" }, false, ["verify"])
    return await crypto.subtle.verify({ name: "Ed25519" }, key, signature as BufferSource, new TextEncoder().encode(message))
  } catch {
    return null
  }
}

