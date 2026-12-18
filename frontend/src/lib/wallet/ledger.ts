/**
 * Test-mode ledger: a tiny simulated chain state shared by all simulated wallets.
 * Balances, positions and activity live in localStorage so they survive reloads.
 * Nothing here touches a real network.
 */
import { useSyncExternalStore } from "react"

import { markets } from "@/data/markets"
import type { Position } from "@/data/positions"
import type { ChainId } from "./types"
import { CHAINS } from "./chains"
import { base58Encode, toHex } from "./encoding"

export interface SimAccount {
  /** Native gas token (ETH on Robinhood/Base, SOL on Solana), in whole units */
  native: number
  /** Token balances by symbol, in whole units */
  tokens: Record<string, number>
}

export interface Funding {
  native: number
  tokens: Record<string, number>
}

export interface SimPosition {
  id: string
  /** Robinhood Chain address that receives the USDC and owns the debt */
  owner: string
  collateralChain: ChainId
  collateralAddress: string
  symbol: string
  amount: number
  debt: number
  apr: number
  openedAt: number
}

export type SimActivityType = "Fund" | "Buy" | "Sell" | "Borrow" | "Repay" | "Add collateral" | "Withdraw" | "Borrow more" | "Close"

export interface SimActivity {
  id: string
  time: number
  type: SimActivityType
  chain: ChainId
  address: string
  asset: string
  amount: number
  usd: number
  gas: number
  tx: string
}

interface LedgerState {
  accounts: Record<string, SimAccount>
  positions: SimPosition[]
  activity: SimActivity[]
  seq: number
}

/* ---------- constants ---------- */

/** Gas every simulated wallet starts with. */
export const DEFAULT_GAS: Record<ChainId, number> = { robinhood: 0.5, base: 0.5, solana: 5 }
/** Gas burned per simulated transaction. */
export const GAS_PER_TX: Record<ChainId, number> = { robinhood: 0.00004, base: 0.00006, solana: 0.000005 }
/** Mock USD prices for gas tokens (only used for net-worth display). */
export const NATIVE_USD: Record<ChainId, number> = { robinhood: 3_400, base: 3_400, solana: 180 }

export const USDC = "USDC"

/** Swap fee charged on simulated buys/sells (like a DEX aggregator). */
export const SWAP_FEE = 0.003

/** Memecoins tradable on a chain (bought on the Markets page, not funded at connect). */
export function tradableTokens(chain: ChainId): string[] {
  return markets.filter((m) => m.chain === CHAINS[chain].appChain).map((m) => m.symbol)
}

export function tokenPrice(symbol: string) {
  return symbol === USDC ? 1 : (markets.find((m) => m.symbol === symbol)?.price ?? 0)
}

/** Starting balance for a new simulated wallet: gas money + USDC. Memecoins are bought on Markets. */
export function defaultFunding(chain: ChainId): Funding {
  return { native: DEFAULT_GAS[chain], tokens: { [USDC]: 10_000 } }
}

export function roundAmount(n: number) {
  if (n >= 1000) return Math.round(n)
  if (n >= 1) return Math.round(n * 100) / 100
  return Math.round(n * 1e6) / 1e6
}

/* ---------- store ---------- */

const KEY = "memelend.testledger.v1"
const empty = (): LedgerState => ({ accounts: {}, positions: [], activity: [], seq: 0 })

function loadState(): LedgerState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...empty(), ...JSON.parse(raw) }
  } catch {
    /* ignore */
  }
  return empty()
}

let state: LedgerState = typeof window === "undefined" ? empty() : loadState()
const listeners = new Set<() => void>()

function commit(next: LedgerState) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* storage full / disabled */
  }
  listeners.forEach((l) => l())
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      state = loadState()
      listeners.forEach((l) => l())
    }
  })
}

export function useLedger(): LedgerState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state
  )
}

export function subscribeLedger(l: () => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

/* ---------- helpers ---------- */

export class LedgerError extends Error {}

const k = (chain: ChainId, address: string) => `${chain}:${address}`

export function getAccount(chain: ChainId, address: string): SimAccount | undefined {
  return state.accounts[k(chain, address)]
}

export function tokenBalance(chain: ChainId, address: string, symbol: string) {
  return getAccount(chain, address)?.tokens[symbol] ?? 0
}

function fakeTx(chain: ChainId, seed: number) {
  const bytes = crypto.getRandomValues(new Uint8Array(chain === "solana" ? 64 : 32))
  bytes[0] = seed & 0xff
  return chain === "solana" ? base58Encode(bytes) : toHex(bytes)
}

const fmt = (n: number, sym: string) => `${n.toLocaleString(undefined, { maximumFractionDigits: 6 })} ${sym}`

/** Mutable working copy for one atomic operation. */
function draft() {
  const next: LedgerState = {
    accounts: Object.fromEntries(Object.entries(state.accounts).map(([key, a]) => [key, { native: a.native, tokens: { ...a.tokens } }])),
    positions: state.positions.map((p) => ({ ...p })),
    activity: [...state.activity],
    seq: state.seq,
  }
  const acct = (chain: ChainId, address: string) => {
    const key = k(chain, address)
    if (!next.accounts[key]) throw new LedgerError(`No simulated account for ${address} on ${CHAINS[chain].label}`)
    return next.accounts[key]
  }
  const gas = (chain: ChainId, address: string) => {
    const a = acct(chain, address)
    const cost = GAS_PER_TX[chain]
    if (a.native < cost)
      throw new LedgerError(`Insufficient ${CHAINS[chain].nativeCurrency.symbol} for gas on ${CHAINS[chain].label} (need ${cost}, have ${fmt(a.native, CHAINS[chain].nativeCurrency.symbol)})`)
    a.native = +(a.native - cost).toFixed(9)
    return cost
  }
  const debit = (chain: ChainId, address: string, symbol: string, amount: number) => {
    const a = acct(chain, address)
    const have = a.tokens[symbol] ?? 0
    if (have + 1e-9 < amount) throw new LedgerError(`Insufficient ${symbol}: have ${fmt(have, symbol)}, need ${fmt(amount, symbol)}`)
    a.tokens[symbol] = roundAmount(have - amount)
  }
  const credit = (chain: ChainId, address: string, symbol: string, amount: number) => {
    const a = acct(chain, address)
    a.tokens[symbol] = roundAmount((a.tokens[symbol] ?? 0) + amount)
  }
  const log = (e: Omit<SimActivity, "id" | "time" | "tx">) => {
    next.seq++
    const entry: SimActivity = { ...e, id: `ACT-${next.seq}`, time: Date.now(), tx: fakeTx(e.chain, next.seq) }
    next.activity = [entry, ...next.activity].slice(0, 200)
    return entry
  }
  return { next, acct, gas, debit, credit, log }
}

function marketOf(symbol: string) {
  const m = markets.find((x) => x.symbol === symbol)
  if (!m || m.ltv === 0) throw new LedgerError(`${symbol} is not an eligible collateral market`)
  return m
}

/* ---------- account funding ---------- */

/** Create the account with default gas if it doesn't exist yet. */
export function ensureAccount(chain: ChainId, address: string) {
  if (getAccount(chain, address)) return
  const d = draft()
  d.next.accounts[k(chain, address)] = { native: DEFAULT_GAS[chain], tokens: {} }
  commit(d.next)
}

/** Replace the account's balances with `funding` (gas + tokens). */
export function fund(chain: ChainId, address: string, funding: Funding) {
  const d = draft()
  const tokens = Object.fromEntries(Object.entries(funding.tokens).filter(([, v]) => v > 0).map(([s, v]) => [s, roundAmount(v)]))
  d.next.accounts[k(chain, address)] = { native: Math.max(0, funding.native), tokens }
  const usd = Object.entries(tokens).reduce((s, [sym, v]) => s + v * tokenPrice(sym), 0)
  d.log({ type: "Fund", chain, address, asset: `${CHAINS[chain].nativeCurrency.symbol} + ${USDC}`, amount: tokens[USDC] ?? 0, usd, gas: 0 })
  commit(d.next)
}

/* ---------- trading (Markets page) ---------- */

export type PayAsset = "USDC" | "native"

/** Price of the asset used to pay for a swap. */
export function payPrice(chain: ChainId, pay: PayAsset) {
  return pay === "native" ? NATIVE_USD[chain] : 1
}

/** Quote a buy (spend `amountIn` of the pay asset) or sell (sell `amountIn` of the token). */
export function quoteSwap(chain: ChainId, symbol: string, side: "buy" | "sell", pay: PayAsset, amountIn: number) {
  const p = tokenPrice(symbol)
  if (!p) return 0
  const usdIn = side === "buy" ? amountIn * payPrice(chain, pay) : amountIn * p
  const usdOut = usdIn * (1 - SWAP_FEE)
  return side === "buy" ? usdOut / p : usdOut / payPrice(chain, pay)
}

export function swap(args: { chain: ChainId; address: string; symbol: string; side: "buy" | "sell"; pay: PayAsset; amountIn: number }) {
  const { chain, address, symbol, side, pay, amountIn } = args
  if (!(amountIn > 0)) throw new LedgerError("Enter an amount")
  if (!tradableTokens(chain).includes(symbol)) throw new LedgerError(`${symbol} doesn't trade on ${CHAINS[chain].label}`)
  const out = quoteSwap(chain, symbol, side, pay, amountIn)
  const d = draft()
  const nativeSym = CHAINS[chain].nativeCurrency.symbol
  const payLabel = pay === "native" ? nativeSym : USDC
  if (side === "buy") {
    if (pay === "native") {
      const a = d.acct(chain, address)
      if (a.native + 1e-12 < amountIn + GAS_PER_TX[chain])
        throw new LedgerError(`Insufficient ${nativeSym}: need ${fmt(amountIn, nativeSym)} + gas, have ${fmt(a.native, nativeSym)}`)
      a.native = +(a.native - amountIn).toFixed(9)
    } else d.debit(chain, address, USDC, amountIn)
    const gas = d.gas(chain, address)
    d.credit(chain, address, symbol, out)
    const e = d.log({ type: "Buy", chain, address, asset: `${symbol} with ${payLabel}`, amount: roundAmount(out), usd: out * tokenPrice(symbol), gas })
    commit(d.next)
    return { tx: e.tx, out: roundAmount(out) }
  }
  d.debit(chain, address, symbol, amountIn)
  const gas = d.gas(chain, address)
  if (pay === "native") {
    const a = d.acct(chain, address)
    a.native = +(a.native + out).toFixed(9)
  } else d.credit(chain, address, USDC, out)
  const e = d.log({ type: "Sell", chain, address, asset: `${symbol} for ${payLabel}`, amount: amountIn, usd: amountIn * tokenPrice(symbol), gas })
  commit(d.next)
  return { tx: e.tx, out: pay === "native" ? +out.toFixed(9) : roundAmount(out) }
}

/* ---------- lending operations ---------- */

export function derive(p: SimPosition) {
  const m = marketOf(p.symbol)
  const price = tokenPrice(p.symbol)
  const collateralUsd = p.amount * price
  const ltv = collateralUsd > 0 ? (p.debt / collateralUsd) * 100 : 0
  const health = p.debt > 0 ? (collateralUsd * m.liquidationThreshold) / 100 / p.debt : Infinity
  const liquidationPrice = p.debt > 0 && p.amount > 0 ? p.debt / ((p.amount * m.liquidationThreshold) / 100) : 0
  const maxBorrow = (collateralUsd * m.ltv) / 100
  return { market: m, price, collateralUsd, ltv, health, liquidationPrice, maxBorrow }
}

export function toPosition(p: SimPosition): Position {
  const d = derive(p)
  return {
    id: p.id,
    collateralSymbol: p.symbol,
    collateralChain: CHAINS[p.collateralChain].appChain,
    collateralAmount: p.amount,
    collateralUsd: d.collateralUsd,
    borrowedUsdc: p.debt,
    ltv: d.ltv,
    liquidationThreshold: d.market.liquidationThreshold,
    liquidationPrice: d.liquidationPrice,
    currentPrice: d.price,
    healthFactor: Number.isFinite(d.health) ? d.health : 99,
    apr: p.apr,
    openedAt: new Date(p.openedAt).toISOString().slice(0, 10),
  }
}

export function openPosition(args: {
  owner: string
  collateralChain: ChainId
  collateralAddress: string
  symbol: string
  amount: number
  borrow: number
}) {
  const m = marketOf(args.symbol)
  if (args.amount <= 0) throw new LedgerError("Enter a collateral amount")
  const maxBorrow = (args.amount * tokenPrice(args.symbol) * m.ltv) / 100
  if (args.borrow > maxBorrow + 1e-6) throw new LedgerError(`Borrow exceeds max LTV ${m.ltv}% (max ${maxBorrow.toFixed(2)} USDC)`)

  const d = draft()
  // 1. lock collateral on its chain
  d.debit(args.collateralChain, args.collateralAddress, args.symbol, args.amount)
  const g1 = d.gas(args.collateralChain, args.collateralAddress)
  // 2. mint position + send USDC on Robinhood Chain
  const g2 = args.collateralChain === "robinhood" && args.collateralAddress === args.owner ? 0 : d.gas("robinhood", args.owner)
  if (args.borrow > 0) d.credit("robinhood", args.owner, USDC, args.borrow)

  d.next.seq++
  const pos: SimPosition = {
    id: `SIM-${1000 + d.next.seq}`,
    owner: args.owner,
    collateralChain: args.collateralChain,
    collateralAddress: args.collateralAddress,
    symbol: args.symbol,
    amount: args.amount,
    debt: roundAmount(args.borrow),
    apr: m.borrowApr,
    openedAt: Date.now(),
  }
  d.next.positions = [pos, ...d.next.positions]
  d.log({ type: "Add collateral", chain: args.collateralChain, address: args.collateralAddress, asset: args.symbol, amount: args.amount, usd: args.amount * tokenPrice(args.symbol), gas: g1 })
  const entry = d.log({ type: "Borrow", chain: "robinhood", address: args.owner, asset: USDC, amount: args.borrow, usd: args.borrow, gas: g2 })
  commit(d.next)
  return { position: pos, tx: entry.tx }
}

function withPosition(id: string) {
  const d = draft()
  const pos = d.next.positions.find((p) => p.id === id)
  if (!pos) throw new LedgerError(`Position ${id} not found`)
  return { d, pos }
}

export function repay(id: string, usdc: number) {
  const { d, pos } = withPosition(id)
  if (usdc <= 0) throw new LedgerError("Enter an amount to repay")
  const amount = Math.min(usdc, pos.debt)
  d.debit("robinhood", pos.owner, USDC, amount)
  const gas = d.gas("robinhood", pos.owner)
  pos.debt = roundAmount(pos.debt - amount)
  const e = d.log({ type: "Repay", chain: "robinhood", address: pos.owner, asset: USDC, amount, usd: amount, gas })
  commit(d.next)
  return { tx: e.tx, repaid: amount }
}

export function borrowMore(id: string, usdc: number) {
  const { d, pos } = withPosition(id)
  if (usdc <= 0) throw new LedgerError("Enter an amount to borrow")
  const { maxBorrow } = derive(pos)
  if (pos.debt + usdc > maxBorrow + 1e-6) throw new LedgerError(`Exceeds max LTV: you can borrow up to ${Math.max(0, maxBorrow - pos.debt).toFixed(2)} more USDC`)
  const gas = d.gas("robinhood", pos.owner)
  d.credit("robinhood", pos.owner, USDC, usdc)
  pos.debt = roundAmount(pos.debt + usdc)
  const e = d.log({ type: "Borrow more", chain: "robinhood", address: pos.owner, asset: USDC, amount: usdc, usd: usdc, gas })
  commit(d.next)
  return { tx: e.tx }
}

export function addCollateral(id: string, amount: number) {
  const { d, pos } = withPosition(id)
  if (amount <= 0) throw new LedgerError("Enter an amount to add")
  d.debit(pos.collateralChain, pos.collateralAddress, pos.symbol, amount)
  const gas = d.gas(pos.collateralChain, pos.collateralAddress)
  pos.amount = roundAmount(pos.amount + amount)
  const e = d.log({ type: "Add collateral", chain: pos.collateralChain, address: pos.collateralAddress, asset: pos.symbol, amount, usd: amount * tokenPrice(pos.symbol), gas })
  commit(d.next)
  return { tx: e.tx }
}

export function withdraw(id: string, amount: number) {
  const { d, pos } = withPosition(id)
  if (amount <= 0) throw new LedgerError("Enter an amount to withdraw")
  if (amount > pos.amount + 1e-9) throw new LedgerError(`Only ${fmt(pos.amount, pos.symbol)} is deposited`)
  const remaining = roundAmount(pos.amount - amount)
  const { market } = derive(pos)
  const maxDebt = (remaining * tokenPrice(pos.symbol) * market.ltv) / 100
  if (pos.debt > maxDebt + 1e-6) throw new LedgerError(`Withdrawal would push LTV above ${market.ltv}%. Repay debt first.`)
  const gas = d.gas(pos.collateralChain, pos.collateralAddress)
  d.credit(pos.collateralChain, pos.collateralAddress, pos.symbol, amount)
  pos.amount = remaining
  const closed = remaining <= 0 && pos.debt <= 0
  if (closed) d.next.positions = d.next.positions.filter((p) => p.id !== id)
  const e = d.log({ type: closed ? "Close" : "Withdraw", chain: pos.collateralChain, address: pos.collateralAddress, asset: pos.symbol, amount, usd: amount * tokenPrice(pos.symbol), gas })
  commit(d.next)
  return { tx: e.tx, closed }
}

export function resetLedger() {
  commit(empty())
}
