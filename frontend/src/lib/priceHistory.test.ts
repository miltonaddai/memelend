import { describe, expect, it } from "vitest"
import { markets } from "@/data/markets"
import { RANGES, priceHistory, rangeSummary, type Range } from "./priceHistory"

const now = Date.UTC(2026, 11, 18, 12, 30)
const wif = markets.find((m) => m.symbol === "WIF")!

describe("simulated price history", () => {
  it.each(Object.keys(RANGES) as Range[])("%s has the right number of points and ends at the current price", (r) => {
    const c = priceHistory(wif, r, now)
    expect(c).toHaveLength(RANGES[r].buckets)
    expect(c.at(-1)!.price).toBeCloseTo(wif.price, 10)
    expect(c.every((x, i) => i === 0 || x.t > c[i - 1].t)).toBe(true)
    expect(c.every((x) => x.price > 0 && x.volume > 0)).toBe(true)
  })

  it("moves by the market's 24h change over the 24H range", () => {
    for (const m of markets) expect(rangeSummary(priceHistory(m, "24H", now)).changePct).toBeCloseTo(m.change24h, 6)
  })

  it("is deterministic per token and differs between tokens", () => {
    expect(priceHistory(wif, "30D", now)).toEqual(priceHistory(wif, "30D", now))
    const bonk = markets.find((m) => m.symbol === "BONK")!
    const shape = (s: typeof wif) => priceHistory(s, "30D", now).map((c) => c.price / s.price)
    expect(shape(bonk)).not.toEqual(shape(wif))
  })

  it("summarises high, low and volume", () => {
    const c = priceHistory(wif, "7D", now)
    const s = rangeSummary(c)
    expect(s.high).toBe(Math.max(...c.map((x) => x.price)))
    expect(s.low).toBe(Math.min(...c.map((x) => x.price)))
    expect(s.volume).toBeCloseTo(c.reduce((a, x) => a + x.volume, 0))
  })
})
