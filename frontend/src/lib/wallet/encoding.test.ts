import { describe, expect, it } from "vitest"

import { base58Decode, base58Encode, formatUnits, seededBytes, shortAddress, toHex, utf8ToHex } from "./encoding"
import { CHAINS, chainFromApp, evmChainName, explorerAddressUrl } from "./chains"

describe("base58", () => {
  it("round-trips arbitrary bytes", () => {
    const bytes = seededBytes("roundtrip", 32)
    expect(toHex(base58Decode(base58Encode(bytes)))).toBe(toHex(bytes))
  })

  it("encodes leading zero bytes as '1'", () => {
    expect(base58Encode(new Uint8Array([0, 0, 1]))).toBe("112")
    expect(base58Decode("112")).toEqual(new Uint8Array([0, 0, 1]))
  })

  it("rejects characters outside the alphabet", () => {
    expect(() => base58Decode("0OIl")).toThrow(/Invalid base58/)
  })
})

describe("formatting", () => {
  it("formats base units with trimmed decimals", () => {
    expect(formatUnits(1_234_500_000_000_000_000n, 18)).toBe("1.2345")
    expect(formatUnits(5_000_000_000n, 9)).toBe("5")
    expect(formatUnits(-1_500_000_000n, 9)).toBe("-1.5")
  })

  it("shortens EVM and Solana addresses", () => {
    expect(shortAddress("0x1234567890abcdef1234567890abcdef12345678")).toBe("0x1234…5678")
    expect(shortAddress("HxJmRHPfZdszQ7FSaK6NMjS1KyeG1L5g5bwA9vZLo2Sy")).toBe("HxJm…o2Sy")
    expect(shortAddress("short")).toBe("short")
  })

  it("hex-encodes UTF-8 text", () => {
    expect(utf8ToHex("hi")).toBe("0x6869")
  })

  it("produces deterministic seeded bytes", () => {
    expect(seededBytes("a", 8)).toEqual(seededBytes("a", 8))
    expect(seededBytes("a", 8)).not.toEqual(seededBytes("b", 8))
  })
})

describe("chains", () => {
  it("uses the testnet chain ids", () => {
    expect(CHAINS.robinhood.chainId).toBe(46630)
    expect(CHAINS.base.chainId).toBe(84532)
    expect(CHAINS.solana.family).toBe("solana")
  })

  it("maps app chain names to configs", () => {
    expect(chainFromApp("Robinhood").id).toBe("robinhood")
    expect(chainFromApp("Solana").id).toBe("solana")
    expect(chainFromApp("Base").id).toBe("base")
  })

  it("builds explorer links (Solana on devnet)", () => {
    expect(explorerAddressUrl(CHAINS.solana, "abc")).toContain("?cluster=devnet")
    expect(explorerAddressUrl(CHAINS.base, "0xabc")).toBe("https://sepolia.basescan.org/address/0xabc")
  })

  it("names known and unknown EVM chains", () => {
    expect(evmChainName(46630)).toBe("Robinhood Chain Testnet")
    expect(evmChainName(1)).toBe("Ethereum")
    expect(evmChainName(999999)).toBe("chain 999999")
  })
})
