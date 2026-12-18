import type { Market } from "@/data/markets"

/**
 * Simulated price history for a market. There is no price feed behind this mock app, so the
 * series is a seeded random walk: the same token always gets the same history. It ends at the
 * token's current price, moves by its 24h change over the last day, and swings with its 7-day volatility.
 */

export type Range = "24H" | "7D" | "30D" | "90D"

export const RANGES: Record<Range, { label: string; buckets: number; hours: number }> = {
  "24H": { label: "24 hours", buckets: 25, hours: 1 },
  "7D": { label: "7 days", buckets: 42, hours: 4 },
  "30D": { label: "30 days", buckets: 60, hours: 12 },
  "90D": { label: "90 days", buckets: 90, hours: 24 },
}

export interface Candle {
  /** bucket end time, ms */
  t: number
  /** closing price of the bucket */
  price: number
  /** USD volume traded in the bucket */
  volume: number
}

const HOUR = 3_600_000
const TOTAL_HOURS = 90 * 24

function hashSeed(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0
    let t = seed
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Standard normal sample (Box-Muller). */
function gauss(rand: () => number) {
  const u = Math.max(rand(), 1e-12)
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand())
}

type MarketLike = Pick<Market, "symbol" | "price" | "change24h" | "volatility7d" | "liquidityUsd">

/** Hourly closes and volumes, oldest first; the last entry is the current hour. */
export function hourlyHistory(m: MarketLike): { price: number[]; volume: number[] } {
  const rand = mulberry32(hashSeed(m.symbol))
  const sigma = m.volatility7d / 100 / Math.sqrt(24 * 365)
  const returns = Array.from({ length: TOTAL_HOURS }, () => gauss(rand) * sigma)

  // Pin the last 24 hours to the 24h change: spread the correction evenly over that day.
  const target = Math.log(1 + m.change24h / 100)
  const last = returns.slice(-24).reduce((a, b) => a + b, 0)
  for (let i = TOTAL_HOURS - 24; i < TOTAL_HOURS; i++) returns[i] += (target - last) / 24

  // Walk backwards from the current price.
  const price = new Array<number>(TOTAL_HOURS + 1)
  price[TOTAL_HOURS] = m.price
  for (let i = TOTAL_HOURS - 1; i >= 0; i--) price[i] = price[i + 1] / Math.exp(returns[i])

  // Volume: a share of liquidity per hour, busier when the price moves more.
  const base = m.liquidityUsd * 0.012
  const volume = price.map((_, i) => {
    const r = i === 0 ? 0 : Math.abs(returns[i - 1]) / Math.max(sigma, 1e-9)
    return base * (0.45 + rand() * 0.6) * (1 + 0.55 * r)
  })
  return { price: price.slice(1), volume: volume.slice(1) }
}

/** Candles for a range, oldest first, ending at `now` (rounded down to the hour). */
export function priceHistory(m: MarketLike, range: Range, now = Date.now()): Candle[] {
  const { buckets, hours } = RANGES[range]
  const h = hourlyHistory(m)
  const end = Math.floor(now / HOUR) * HOUR
  const out: Candle[] = []
  for (let b = 0; b < buckets; b++) {
    const lastIdx = TOTAL_HOURS - 1 - (buckets - 1 - b) * hours
    let vol = 0
    for (let k = 0; k < hours; k++) vol += h.volume[lastIdx - k]
    out.push({ t: end - (buckets - 1 - b) * hours * HOUR, price: h.price[lastIdx], volume: vol })
  }
  return out
}

export function rangeSummary(candles: Candle[]) {
  const prices = candles.map((c) => c.price)
  const first = prices[0]
  const last = prices[prices.length - 1]
  return {
    high: Math.max(...prices),
    low: Math.min(...prices),
    changePct: ((last - first) / first) * 100,
    volume: candles.reduce((s, c) => s + c.volume, 0),
  }
}

export function formatTime(t: number, range: Range, long = false) {
  const d = new Date(t)
  if (range === "24H") return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false })
  if (range === "7D")
    return long
      ? d.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })
      : d.toLocaleDateString("en-US", { weekday: "short", day: "numeric" })
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(long ? { year: "numeric" } : {}) })
}
