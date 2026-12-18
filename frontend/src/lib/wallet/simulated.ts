import type { ChainConfig, ChainFamily, TestScenario, WalletAdapter, WalletChangeEvent } from "./types"
import { WalletError } from "./evm"
import { base58Encode, seededBytes, toHex } from "./encoding"
import { ensureAccount, getAccount, DEFAULT_GAS } from "./ledger"

export const SCENARIOS: { id: TestScenario; label: string; description: string }[] = [
  { id: "success", label: "Happy path", description: "Wallet approves every request." },
  { id: "reject", label: "User rejects connect", description: "The connect prompt is rejected (EIP-1193 code 4001)." },
  { id: "wrong-network", label: "Wrong network", description: "EVM wallet starts on Ethereum mainnet and must switch." },
  { id: "slow", label: "Slow wallet", description: "Every request takes ~3.5s, to test loading states." },
  { id: "sign-reject", label: "Rejects signature", description: "Connects fine, but rejects message signing." },
  { id: "locked", label: "Locked wallet", description: "Wallet is locked and returns a pending-request error." },
]

const SIM_WALLETS: { key: string; name: string; family: ChainFamily }[] = [
  { key: "metamask", name: "MetaMask", family: "evm" },
  { key: "coinbase", name: "Coinbase Wallet", family: "evm" },
  { key: "rabby", name: "Rabby", family: "evm" },
  { key: "robinhood", name: "Robinhood Wallet", family: "evm" },
  { key: "phantom", name: "Phantom", family: "solana" },
  { key: "solflare", name: "Solflare", family: "solana" },
  { key: "backpack", name: "Backpack", family: "solana" },
]

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** PKCS#8 wrapper for a raw 32-byte Ed25519 seed. */
const ED25519_PKCS8_PREFIX = new Uint8Array([0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20])

async function ed25519FromSeed(seed: Uint8Array) {
  const pkcs8 = new Uint8Array(48)
  pkcs8.set(ED25519_PKCS8_PREFIX)
  pkcs8.set(seed, 16)
  const privateKey = await crypto.subtle.importKey("pkcs8", pkcs8, { name: "Ed25519" }, true, ["sign"])
  const jwk = await crypto.subtle.exportKey("jwk", privateKey)
  const pub = Uint8Array.from(atob(jwk.x!.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))
  return { privateKey, publicKey: pub }
}

function createSimAdapter(def: (typeof SIM_WALLETS)[number], getScenario: () => TestScenario): WalletAdapter {
  const listeners = new Set<(ev: WalletChangeEvent) => void>()
  let evmChainId = 1
  let solKey: { privateKey: CryptoKey; publicKey: Uint8Array } | null | undefined

  const latency = () => sleep(getScenario() === "slow" ? 3500 : 450 + Math.random() * 300)
  const emit = (ev: WalletChangeEvent) => listeners.forEach((l) => l(ev))

  async function solanaKey() {
    if (solKey === undefined) {
      try {
        solKey = await ed25519FromSeed(seededBytes(`memelend-sim-${def.key}`, 32))
      } catch {
        solKey = null // browser without Ed25519 in WebCrypto
      }
    }
    return solKey
  }

  async function addressFor(): Promise<string> {
    if (def.family === "evm") return toHex(seededBytes(`memelend-sim-${def.key}`, 20))
    const key = await solanaKey()
    return base58Encode(key?.publicKey ?? seededBytes(`memelend-sim-${def.key}`, 32))
  }

  return {
    id: `sim:${def.key}`,
    name: `${def.name}`,
    family: def.family,
    simulated: true,
    detected: true,

    async connect(chain: ChainConfig, opts) {
      const scenario = opts?.silent ? "success" : getScenario()
      await latency()
      if (scenario === "reject") throw new WalletError("User rejected the request.", 4001)
      if (scenario === "locked") throw new WalletError(`${def.name} is locked. Unlock it and try again.`, -32002)
      if (def.family === "evm") evmChainId = scenario === "wrong-network" ? 1 : (chain.chainId ?? 1)
      const address = await addressFor()
      // Every simulated account starts with gas money on the chain it connects to.
      ensureAccount(chain.id, address)
      return { address, evmChainId: def.family === "evm" ? evmChainId : undefined }
    },

    async disconnect() {
      await sleep(150)
    },

    async getChainId() {
      return evmChainId
    },

    async switchChain(chain) {
      await latency()
      if (getScenario() === "reject") throw new WalletError("User rejected the network switch.", 4001)
      evmChainId = chain.chainId ?? evmChainId
      emit({ evmChainId })
    },

    async signMessage(address, message) {
      await latency()
      if (getScenario() === "sign-reject") throw new WalletError("User rejected the signature request.", 4001)
      if (def.family === "solana") {
        const key = await solanaKey()
        if (key) {
          const sig = new Uint8Array(await crypto.subtle.sign({ name: "Ed25519" }, key.privateKey, new TextEncoder().encode(message)))
          return { signature: toHex(sig), signatureBytes: sig, publicKey: key.publicKey }
        }
        const sig = seededBytes(address + message, 64)
        return { signature: toHex(sig), signatureBytes: sig }
      }
      // 65-byte r||s||v shaped signature (not cryptographically valid)
      const sig = seededBytes(address + message, 65)
      sig[64] = 27
      return { signature: toHex(sig), signatureBytes: sig }
    },

    async getBalance(address, chain) {
      await sleep(120)
      const native = getAccount(chain.id, address)?.native ?? DEFAULT_GAS[chain.id]
      // whole units -> base units (keep 9 decimals of precision, then scale)
      return BigInt(Math.round(native * 1e9)) * 10n ** BigInt(chain.nativeCurrency.decimals - 9)
    },

    onChange(cb) {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
  }
}

export function createSimulatedAdapters(getScenario: () => TestScenario): WalletAdapter[] {
  return SIM_WALLETS.map((w) => createSimAdapter(w, getScenario))
}
