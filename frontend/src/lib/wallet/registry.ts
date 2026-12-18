import type { ChainFamily, WalletAdapter } from "./types"
import { WalletError, createEvmAdapter, legacyEvmName, type Eip1193Provider, type Eip6963Info } from "./evm"
import {
  createLegacySolanaAdapter,
  createStandardSolanaAdapter,
  isSolanaStandardWallet,
  type LegacySolanaProvider,
  type StdWallet,
} from "./solana"

/** Wallets we suggest installing when they aren't detected. `match` is compared against detected names/ids. */
const KNOWN: { name: string; family: ChainFamily; installUrl: string; match: RegExp }[] = [
  { name: "MetaMask", family: "evm", installUrl: "https://metamask.io/download/", match: /metamask/i },
  { name: "Coinbase Wallet", family: "evm", installUrl: "https://www.coinbase.com/wallet/downloads", match: /coinbase/i },
  { name: "Rabby", family: "evm", installUrl: "https://rabby.io/", match: /rabby/i },
  { name: "Phantom", family: "solana", installUrl: "https://phantom.com/download", match: /phantom/i },
  { name: "Solflare", family: "solana", installUrl: "https://solflare.com/download", match: /solflare/i },
  { name: "Backpack", family: "solana", installUrl: "https://backpack.app/download", match: /backpack/i },
]

const evm = new Map<string, WalletAdapter>()
const sol = new Map<string, WalletAdapter>()
const listeners = new Set<() => void>()
let snapshot: WalletAdapter[] = []
let started = false
const cache = new Map<string, WalletAdapter>()
const cached = (id: string, make: () => WalletAdapter) => {
  if (!cache.has(id)) cache.set(id, make())
  return cache.get(id)!
}

function rebuild() {
  const detected = [...evm.values(), ...sol.values()]

  // Legacy fallbacks, only if nothing modern announced itself for that family.
  const w = window as unknown as {
    ethereum?: Eip1193Provider
    phantom?: { solana?: LegacySolanaProvider }
    solflare?: LegacySolanaProvider
    solana?: LegacySolanaProvider
  }
  if (evm.size === 0 && w.ethereum) {
    detected.push(cached("injected:evm", () => createEvmAdapter(w.ethereum!, { id: "injected:evm", name: legacyEvmName(w.ethereum!) })))
  }
  if (!detected.some((a) => /phantom/i.test(a.name)) && w.phantom?.solana) {
    detected.push(cached("legacy:phantom", () => createLegacySolanaAdapter(w.phantom!.solana!, "legacy:phantom", "Phantom")))
  }
  if (!detected.some((a) => /solflare/i.test(a.name)) && w.solflare?.isSolflare) {
    detected.push(cached("legacy:solflare", () => createLegacySolanaAdapter(w.solflare!, "legacy:solflare", "Solflare")))
  }
  if (!detected.some((a) => a.family === "solana") && w.solana) {
    detected.push(cached("legacy:solana", () => createLegacySolanaAdapter(w.solana!, "legacy:solana", "Solana wallet")))
  }

  const missing: WalletAdapter[] = KNOWN.filter((k) => !detected.some((d) => d.family === k.family && k.match.test(d.name + d.id))).map(
    (k) => cached(`missing:${k.name}`, () => notInstalled(k.name, k.family, k.installUrl))
  )

  snapshot = [...detected, ...missing]
  listeners.forEach((l) => l())
}

function notInstalled(name: string, family: ChainFamily, installUrl: string): WalletAdapter {
  const fail = async (): Promise<never> => {
    throw new WalletError(`${name} is not installed in this browser`)
  }
  return {
    id: `missing:${name.toLowerCase().replace(/\s+/g, "-")}`,
    name,
    family,
    simulated: false,
    detected: false,
    installUrl,
    connect: fail,
    disconnect: async () => {},
    signMessage: fail,
    getBalance: fail,
  }
}

function start() {
  if (started || typeof window === "undefined") return
  started = true

  // EIP-6963: multi injected provider discovery
  window.addEventListener("eip6963:announceProvider", ((e: CustomEvent<{ info: Eip6963Info; provider: Eip1193Provider }>) => {
    const { info, provider } = e.detail
    const id = info.rdns || info.uuid
    if (evm.has(id)) return
    evm.set(id, createEvmAdapter(provider, { id, name: info.name, icon: info.icon }))
    rebuild()
  }) as EventListener)
  window.dispatchEvent(new Event("eip6963:requestProvider"))

  // Wallet Standard: Solana wallets
  const api = {
    register(...wallets: StdWallet[]) {
      for (const wallet of wallets) {
        if (!isSolanaStandardWallet(wallet)) continue
        const adapter = createStandardSolanaAdapter(wallet)
        if (!sol.has(adapter.id)) sol.set(adapter.id, adapter)
      }
      rebuild()
      return () => {
        wallets.forEach((wallet) => sol.delete(`std:${wallet.name}`))
        rebuild()
      }
    },
  }
  window.addEventListener("wallet-standard:register-wallet", ((e: CustomEvent<(a: typeof api) => void>) => {
    try {
      e.detail(api)
    } catch (err) {
      console.warn("[wallet] wallet-standard registration failed", err)
    }
  }) as EventListener)
  window.dispatchEvent(new CustomEvent("wallet-standard:app-ready", { detail: api }))

  rebuild()
  // Some extensions inject late: re-scan legacy globals a few times.
  ;[300, 1000, 2500].forEach((ms) => setTimeout(rebuild, ms))
}

export const walletRegistry = {
  subscribe(listener: () => void) {
    start()
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
  getSnapshot() {
    return snapshot
  },
  refresh() {
    window.dispatchEvent(new Event("eip6963:requestProvider"))
    rebuild()
  },
}
