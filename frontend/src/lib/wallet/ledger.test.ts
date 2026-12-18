import { beforeEach, describe, expect, it } from "vitest"

import {
  DEFAULT_GAS,
  GAS_PER_TX,
  NATIVE_USD,
  SWAP_FEE,
  USDC,
  addCollateral,
  borrowMore,
  defaultFunding,
  derive,
  ensureAccount,
  fund,
  getAccount,
  openPosition,
  quoteSwap,
  repay,
  resetLedger,
  swap,
  tokenBalance,
  tokenPrice,
  tradableTokens,
  withdraw,
} from "./ledger"

const RH = "0x00000000000000000000000000000000000000aa"
const SOL = "So1anaTestAddress1111111111111111111111111"
const WIF_PRICE = tokenPrice("WIF")

beforeEach(() => resetLedger())

describe("funding", () => {
  it("defaults to gas money + USDC only (no memecoins)", () => {
    expect(defaultFunding("robinhood")).toEqual({ native: 0.5, tokens: { USDC: 10_000 } })
    expect(defaultFunding("solana")).toEqual({ native: 5, tokens: { USDC: 10_000 } })
    expect(defaultFunding("base").native).toBe(0.5)
  })

  it("creates accounts with default gas on first connect", () => {
    ensureAccount("solana", SOL)
    expect(getAccount("solana", SOL)).toEqual({ native: DEFAULT_GAS.solana, tokens: {} })
    // does not overwrite an existing account
    fund("solana", SOL, { native: 1, tokens: { USDC: 5 } })
    ensureAccount("solana", SOL)
    expect(getAccount("solana", SOL)!.native).toBe(1)
  })

  it("replaces balances and drops zero entries", () => {
    fund("robinhood", RH, { native: 2, tokens: { USDC: 2500, HOODCAT: 0 } })
    expect(getAccount("robinhood", RH)).toEqual({ native: 2, tokens: { USDC: 2500 } })
  })
})

describe("trading", () => {
  beforeEach(() => fund("solana", SOL, { native: 3, tokens: { USDC: 20_000 } }))

  it("lists only the chain's own memecoins", () => {
    expect(tradableTokens("solana")).toContain("WIF")
    expect(tradableTokens("solana")).not.toContain("DEGEN")
    expect(tradableTokens("base")).toContain("DEGEN")
  })

  it("buys with USDC at market price minus the swap fee, paying gas", () => {
    const { out } = swap({ chain: "solana", address: SOL, symbol: "WIF", side: "buy", pay: "USDC", amountIn: 15_000 })
    expect(out).toBeCloseTo((15_000 * (1 - SWAP_FEE)) / WIF_PRICE, 0)
    expect(tokenBalance("solana", SOL, USDC)).toBe(5_000)
    expect(getAccount("solana", SOL)!.native).toBeCloseTo(3 - GAS_PER_TX.solana, 9)
  })

  it("buys with the native gas token", () => {
    swap({ chain: "solana", address: SOL, symbol: "BONK", side: "buy", pay: "native", amountIn: 1 })
    expect(getAccount("solana", SOL)!.native).toBeCloseTo(2 - GAS_PER_TX.solana, 9)
    expect(tokenBalance("solana", SOL, "BONK")).toBeCloseTo((NATIVE_USD.solana * (1 - SWAP_FEE)) / tokenPrice("BONK"), -1)
  })

  it("keeps enough native for gas when paying with it", () => {
    expect(() => swap({ chain: "solana", address: SOL, symbol: "BONK", side: "buy", pay: "native", amountIn: 3 })).toThrow(/Insufficient SOL/)
  })

  it("sells for USDC", () => {
    swap({ chain: "solana", address: SOL, symbol: "WIF", side: "buy", pay: "USDC", amountIn: 1_000 })
    const held = tokenBalance("solana", SOL, "WIF")
    const { out } = swap({ chain: "solana", address: SOL, symbol: "WIF", side: "sell", pay: "USDC", amountIn: held })
    expect(tokenBalance("solana", SOL, "WIF")).toBe(0)
    expect(out).toBeCloseTo(held * WIF_PRICE * (1 - SWAP_FEE), 1)
  })

  it("rejects tokens from another chain and empty amounts", () => {
    expect(() => swap({ chain: "solana", address: SOL, symbol: "DEGEN", side: "buy", pay: "USDC", amountIn: 10 })).toThrow(/doesn't trade/)
    expect(() => swap({ chain: "solana", address: SOL, symbol: "WIF", side: "buy", pay: "USDC", amountIn: 0 })).toThrow(/Enter an amount/)
  })

  it("quotes consistently with execution", () => {
    const quote = quoteSwap("solana", "WIF", "buy", "USDC", 500)
    const { out } = swap({ chain: "solana", address: SOL, symbol: "WIF", side: "buy", pay: "USDC", amountIn: 500 })
    expect(out).toBeCloseTo(quote, 2)
  })
})

describe("lending", () => {
  beforeEach(() => {
    fund("robinhood", RH, { native: 0.1, tokens: { USDC: 50 } })
    fund("solana", SOL, { native: 2, tokens: { WIF: 10_000 } })
  })

  const open = (amount = 5_000, borrow = 1_000) =>
    openPosition({ owner: RH, collateralChain: "solana", collateralAddress: SOL, symbol: "WIF", amount, borrow }).position

  it("locks collateral, pays gas on both chains and sends USDC to Robinhood", () => {
    const pos = open()
    expect(tokenBalance("solana", SOL, "WIF")).toBe(5_000)
    expect(tokenBalance("robinhood", RH, USDC)).toBe(1_050)
    expect(getAccount("solana", SOL)!.native).toBeCloseTo(2 - GAS_PER_TX.solana, 9)
    expect(getAccount("robinhood", RH)!.native).toBeCloseTo(0.1 - GAS_PER_TX.robinhood, 9)
    expect(derive(pos).ltv).toBeCloseTo((1_000 / (5_000 * WIF_PRICE)) * 100, 6)
  })

  it("enforces balance and max LTV when opening", () => {
    expect(() => open(20_000, 10)).toThrow(/Insufficient WIF/)
    expect(() => open(1_000, 1_000)).toThrow(/max LTV 25%/)
  })

  it("caps repayment at the remaining debt", () => {
    const pos = open()
    fund("robinhood", RH, { native: 0.1, tokens: { USDC: 5_000 } })
    expect(repay(pos.id, 99_999).repaid).toBe(1_000)
    expect(tokenBalance("robinhood", RH, USDC)).toBe(4_000)
  })

  it("caps borrowing more at max LTV", () => {
    const pos = open()
    expect(() => borrowMore(pos.id, 100_000)).toThrow(/Exceeds max LTV/)
    borrowMore(pos.id, 100)
    expect(tokenBalance("robinhood", RH, USDC)).toBe(1_150)
  })

  it("blocks withdrawals that break LTV and closes fully repaid positions", () => {
    const pos = open()
    expect(() => withdraw(pos.id, 5_000)).toThrow(/Repay debt first/)
    addCollateral(pos.id, 1_000)
    expect(tokenBalance("solana", SOL, "WIF")).toBe(4_000)
    repay(pos.id, 1_000)
    expect(withdraw(pos.id, 6_000).closed).toBe(true)
    expect(tokenBalance("solana", SOL, "WIF")).toBe(10_000)
  })

  it("fails atomically when gas runs out", () => {
    fund("solana", SOL, { native: 0, tokens: { WIF: 10_000 } })
    expect(() => open()).toThrow(/Insufficient SOL for gas/)
    expect(tokenBalance("solana", SOL, "WIF")).toBe(10_000)
    expect(tokenBalance("robinhood", RH, USDC)).toBe(50)
  })
})
