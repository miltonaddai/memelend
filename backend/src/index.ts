import cors from "cors"
import express from "express"

import { markets } from "./data/markets.js"
import { positions, activity } from "./data/positions.js"
import { pools } from "./data/pools.js"
import { liquidations, atRisk } from "./data/liquidations.js"
import { protocolStats, tvlHistory, chainBreakdown, oracleSources } from "./data/stats.js"

const app = express()
const PORT = Number(process.env.PORT ?? 4003)

app.use(cors())
app.use(express.json())

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "memelend-backend", time: new Date().toISOString() })
})

app.get("/api/markets", (_req, res) => {
  res.json(markets)
})

app.get("/api/markets/:symbol", (req, res) => {
  const m = markets.find((x) => x.symbol.toLowerCase() === req.params.symbol.toLowerCase())
  if (!m) {
    res.status(404).json({ error: "Market not found" })
    return
  }
  res.json(m)
})

app.get("/api/positions", (_req, res) => {
  res.json({ positions, activity })
})

app.get("/api/pools", (_req, res) => {
  res.json(pools)
})

app.get("/api/liquidations", (_req, res) => {
  res.json({ liquidations, atRisk })
})

app.get("/api/stats", (_req, res) => {
  res.json({ ...protocolStats, tvlHistory, chainBreakdown })
})

// Mock oracle: returns slightly jittered prices, as if refreshed every 2 seconds.
app.get("/api/oracle/prices", (_req, res) => {
  res.json({
    updatedAt: new Date().toISOString(),
    intervalMs: 2000,
    sources: oracleSources,
    prices: markets.map((m) => ({
      symbol: m.symbol,
      chain: m.chain,
      price: m.price * (1 + (Math.random() - 0.5) * 0.01),
    })),
  })
})

app.listen(PORT, () => {
  console.log(`MemeLend mock API listening on http://localhost:${PORT}`)
})
