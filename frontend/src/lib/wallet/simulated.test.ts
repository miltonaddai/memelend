import { beforeEach, describe, expect, it } from "vitest"

import type { TestScenario, WalletAdapter } from "./types"
import { CHAINS } from "./chains"
import { base58Decode, toHex } from "./encoding"
import { createSimulatedAdapters } from "./simulated"
import { verifyEd25519 } from "./solana"
import { fund, getAccount, resetLedger } from "./ledger"

let scenario: TestScenario = "success"
const adapters = createSimulatedAdapters(() => scenario)
const get = (id: string) => adapters.find((a) => a.id === id) as WalletAdapter
const metamask = get("sim:metamask")
const phantom = get("sim:phantom")

beforeEach(() => {
  scenario = "success"
  resetLedger()
})

describe("simulated wallets", () => {
  it("offers EVM and Solana wallets with no logos", () => {
    expect(adapters.filter((a) => a.family === "evm").map((a) => a.name)).toEqual(["MetaMask", "Coinbase Wallet", "Rabby", "Robinhood Wallet"])
    expect(adapters.filter((a) => a.family === "solana").map((a) => a.name)).toEqual(["Phantom", "Solflare", "Backpack"])
    expect(adapters.every((a) => a.icon === undefined && a.simulated && a.detected)).toBe(true)
  })

  it("connects on the requested EVM chain with gas money", async () => {
    const { address, evmChainId } = await metamask.connect(CHAINS.robinhood)
    expect(address).toMatch(/^0x[0-9a-f]{40}$/)
    expect(evmChainId).toBe(46630)
    expect(getAccount("robinhood", address)!.native).toBe(0.5)
    expect(await metamask.getBalance(address, CHAINS.robinhood)).toBe(500_000_000_000_000_000n)
  })

  it("reads balances from the ledger", async () => {
    const { address } = await phantom.connect(CHAINS.solana)
    fund("solana", address, { native: 2.5, tokens: {} })
    expect(await phantom.getBalance(address, CHAINS.solana)).toBe(2_500_000_000n)
  })

  it("signs Solana messages with a real Ed25519 key matching the address", async () => {
    const { address } = await phantom.connect(CHAINS.solana)
    const sig = await phantom.signMessage(address, "hello")
    expect(toHex(base58Decode(address))).toBe(toHex(sig.publicKey!))
    expect(await verifyEd25519(sig.publicKey!, "hello", sig.signatureBytes!)).toBe(true)
    expect(await verifyEd25519(sig.publicKey!, "tampered", sig.signatureBytes!)).toBe(false)
  })

  it("returns 65-byte EVM signatures", async () => {
    const { address } = await metamask.connect(CHAINS.base)
    const { signature } = await metamask.signMessage(address, "hi")
    expect(signature).toMatch(/^0x[0-9a-f]{130}$/)
  })

  it("rejects connect with code 4001", async () => {
    scenario = "reject"
    await expect(metamask.connect(CHAINS.base)).rejects.toMatchObject({ code: 4001 })
  })

  it("reports a locked wallet", async () => {
    scenario = "locked"
    await expect(phantom.connect(CHAINS.solana)).rejects.toThrow(/locked/)
  })

  it("starts on the wrong network and can switch", async () => {
    scenario = "wrong-network"
    expect((await metamask.connect(CHAINS.base)).evmChainId).toBe(1)
    await metamask.switchChain!(CHAINS.base)
    expect(await metamask.getChainId!()).toBe(84532)
  })

  it("rejects signatures in the sign-reject scenario", async () => {
    const { address } = await metamask.connect(CHAINS.robinhood)
    scenario = "sign-reject"
    await expect(metamask.signMessage(address, "x")).rejects.toMatchObject({ code: 4001 })
  })

  it("silent reconnects ignore the failure scenario", async () => {
    const first = await metamask.connect(CHAINS.robinhood)
    scenario = "reject"
    expect((await metamask.connect(CHAINS.robinhood, { silent: true })).address).toBe(first.address)
  })
})
