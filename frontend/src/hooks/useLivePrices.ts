import { useEffect, useState } from "react"
import { markets } from "@/data/markets"

export interface LivePrice {
  symbol: string
  price: number
  prev: number
  updatedAt: number
  tick: number
}

/** Mock oracle: nudges every market price every 2 seconds (no real feed). */
export function useLivePrices(intervalMs = 2000) {
  const [prices, setPrices] = useState<Record<string, LivePrice>>(() =>
    Object.fromEntries(
      markets.map((m) => [m.symbol, { symbol: m.symbol, price: m.price, prev: m.price, updatedAt: Date.now(), tick: 0 }])
    )
  )

  useEffect(() => {
    const id = setInterval(() => {
      setPrices((prev) => {
        const next: Record<string, LivePrice> = {}
        for (const [sym, p] of Object.entries(prev)) {
          const drift = (Math.random() - 0.5) * 0.012
          next[sym] = { symbol: sym, price: p.price * (1 + drift), prev: p.price, updatedAt: Date.now(), tick: p.tick + 1 }
        }
        return next
      })
    }, intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])

  return prices
}
