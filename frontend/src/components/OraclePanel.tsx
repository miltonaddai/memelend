import { Link } from "react-router-dom"
import { useEffect, useState } from "react"
import { Radio } from "lucide-react"

import { cn, price as fmtPrice } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { markets } from "@/data/markets"
import { oracleSources } from "@/data/stats"
import { useLivePrices } from "@/hooks/useLivePrices"
import { ChainBadge } from "@/components/shared"

export function OraclePanel({ limit = 8, className }: { limit?: number; className?: string }) {
  const prices = useLivePrices(2000)
  const [ago, setAgo] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setAgo((a) => (a + 0.2 >= 2 ? 0 : a + 0.2)), 200)
    return () => clearInterval(id)
  }, [])

  return (
    <Card className={cn("gap-3 py-4", className)}>
      <CardHeader className="flex-row flex-wrap gap-2 items-center justify-between px-4">
        <CardTitle className="flex items-center gap-2 text-base">
          <Radio className="size-4" strokeWidth={3} /> Oracle prices
        </CardTitle>
        <Badge variant="lime">
          <span className="inline-block size-2 animate-blink rounded-full bg-black" /> 2s
        </Badge>
      </CardHeader>
      <CardContent className="px-4">
        <div className="mb-3 flex items-center justify-between text-[11px] font-bold uppercase text-muted-foreground">
          <span>Last update {ago.toFixed(1)}s ago</span>
          <span>Deviation guard ±3%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-sm border-2 border-black bg-white">
          <div className="h-full bg-yellow transition-[width] duration-200" style={{ width: `${(ago / 2) * 100}%` }} />
        </div>
        <ul className="mt-3 divide-y-2 divide-black/80">
          {markets.slice(0, limit).map((m) => {
            const p = prices[m.symbol]
            const up = p.price >= p.prev
            return (
              <li key={m.symbol} className="flex items-center justify-between gap-2 py-1.5 text-sm">
                <div className="flex items-center gap-2">
                  <Link to={`/markets/${m.symbol}`} className="font-bold hover:underline">{m.symbol}</Link>
                  <ChainBadge chain={m.chain} className="px-1 text-[9px]" />
                </div>
                <div key={p.tick} className="flex animate-flash items-center gap-1 rounded-sm px-1 font-bold tabular-nums">
                  {fmtPrice(p.price)}
                  <span className={up ? "text-lime" : "text-red"} style={up ? { WebkitTextStroke: "0.5px #000" } : undefined}>
                    {up ? "▲" : "▼"}
                  </span>
                </div>
              </li>
            )
          })}
        </ul>
        <div className="mt-3 space-y-1.5">
          {oracleSources.map((s) => (
            <div key={s.name} className="flex items-center justify-between rounded-sm border-2 border-black bg-secondary px-2 py-1 text-[11px] font-bold">
              <span>{s.name}</span>
              <span className="text-muted-foreground">{s.role}</span>
              <span className="text-lime" style={{ WebkitTextStroke: "0.4px #000" }}>● {s.latencyMs}ms</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
