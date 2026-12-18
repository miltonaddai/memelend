import { useEffect, useState } from "react"
import { Bot, Pause, Play, Zap } from "lucide-react"

import { cn, compact, usd } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { atRisk, liquidationBots, liquidations as seed, type Liquidation } from "@/data/liquidations"
import { ChainBadge, PageHeader, StatTile } from "@/components/shared"

const coins = ["POPCAT", "ROBINU", "DEGEN", "MOCHI", "GIGA", "BONK", "WIF"]
const chains: Record<string, Liquidation["chain"]> = { POPCAT: "Solana", ROBINU: "Robinhood", DEGEN: "Base", MOCHI: "Base", GIGA: "Solana", BONK: "Solana", WIF: "Solana" } as const

export default function Liquidations() {
  const [feed, setFeed] = useState<Liquidation[]>(seed)
  const [live, setLive] = useState(true)
  const [block, setBlock] = useState(48_221_904)

  useEffect(() => {
    if (!live) return
    const id = setInterval(() => {
      setBlock((b) => b + 1)
      setFeed((prev) => {
        const coin = coins[Math.floor(Math.random() * coins.length)]
        const seized = 800 + Math.random() * 40_000
        const n: Liquidation = {
          id: `LIQ-${88232 + prev.length}`,
          time: "00:00:00",
          position: `POS-${String(1000 + Math.floor(Math.random() * 400))}`,
          borrower: `0x${Math.floor(Math.random() * 0xffff).toString(16).padStart(4, "0")}…${Math.floor(Math.random() * 0xffff).toString(16).padStart(4, "0")}`,
          collateral: coin,
          chain: chains[coin],
          collateralSeizedUsd: seized,
          debtRepaidUsdc: seized * 0.92,
          healthBefore: 0.86 + Math.random() * 0.13,
          bonusPct: 6 + Math.floor(Math.random() * 9),
          liquidator: `bot-sweep-${String(1 + Math.floor(Math.random() * 12)).padStart(2, "0")}`,
          route: "Aggregator",
          status: Math.random() > 0.7 ? "Settling" : "Swept",
        }
        return [n, ...prev].slice(0, 40)
      })
    }, 3500)
    return () => clearInterval(id)
  }, [live])

  const vol = feed.reduce((s, l) => s + l.collateralSeizedUsd, 0)

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader
        title="Liquidations"
        subtitle="Live sweep of positions with health factor below 1.0. Bot network sells seized collateral through aggregators to limit slippage."
        actions={
          <>
            <div className="flex items-center gap-2 rounded-md border-[3px] border-black bg-white px-3 py-1.5 shadow-[3px_3px_0_0_var(--shadow)]">
              <Label htmlFor="live">Live</Label>
              <Switch id="live" checked={live} onCheckedChange={setLive} />
            </div>
            <Button variant={live ? "destructive" : "lime"} onClick={() => setLive((v) => !v)}>
              {live ? <Pause strokeWidth={3} /> : <Play strokeWidth={3} />} {live ? "Pause feed" : "Resume feed"}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 px-4 sm:px-6 pt-5 xl:grid-cols-5">
        <StatTile label="Block" value={block.toLocaleString()} tone="ink" hint={<span className="flex items-center gap-1"><span className={cn("inline-block size-2 rounded-full bg-lime", live && "animate-blink")} /> {live ? "Streaming" : "Paused"}</span>} />
        <StatTile label="Liquidations (feed)" value={feed.length} hint="Latest events" />
        <StatTile label="Seized collateral" value={compact(vol, "$")} tone="red" hint="In current feed" />
        <StatTile label="Positions at risk" value="12,408" tone="orange" hint="Health 1.00 – 1.30" />
        <StatTile label="Active bots" value={48} tone="yellow" hint="Avg. sweep 420ms" />
      </div>

      <div className="grid grid-cols-1 gap-5 px-4 sm:px-6 py-5 2xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 overflow-hidden rounded-md border-[3px] border-black bg-white shadow-[4px_4px_0_0_var(--shadow)]">
          <div className="flex items-center justify-between border-b-[3px] border-black bg-red px-4 py-2.5 text-white">
            <div className="flex items-center gap-2 font-display uppercase"><Zap className="size-5" strokeWidth={3} /> Live liquidation feed</div>
            <Badge variant="ink">health &lt; 1.00</Badge>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-black">
                <TableHead>ID</TableHead><TableHead>Position</TableHead><TableHead>Borrower</TableHead><TableHead>Collateral</TableHead>
                <TableHead>Seized</TableHead><TableHead>Debt repaid</TableHead><TableHead>HF before</TableHead><TableHead>Bonus</TableHead>
                <TableHead>Liquidator</TableHead><TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {feed.map((l, i) => (
                <TableRow key={l.id} className={cn(i === 0 && live && "animate-flash")}>
                  <TableCell className="font-mono text-xs">{l.id}</TableCell>
                  <TableCell className="font-bold">{l.position}</TableCell>
                  <TableCell className="font-mono text-xs">{l.borrower}</TableCell>
                  <TableCell>
                    <span className="flex items-center gap-2 font-bold">{l.collateral} <ChainBadge chain={l.chain} /></span>
                  </TableCell>
                  <TableCell className="tabular-nums">{usd(l.collateralSeizedUsd, 0)}</TableCell>
                  <TableCell className="tabular-nums">{usd(l.debtRepaidUsdc, 0)}</TableCell>
                  <TableCell><Badge variant="destructive">{l.healthBefore.toFixed(2)}</Badge></TableCell>
                  <TableCell>{l.bonusPct}%</TableCell>
                  <TableCell className="font-mono text-xs">{l.liquidator}</TableCell>
                  <TableCell><Badge variant={l.status === "Swept" ? "lime" : l.status === "Settling" ? "default" : "orange"}>{l.status}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader className="flex-row flex-wrap gap-2 items-center justify-between">
              <CardTitle className="text-base">Watchlist · at risk</CardTitle>
              <Badge variant="orange">HF &lt; 1.30</Badge>
            </CardHeader>
            <CardContent className="space-y-2">
              {atRisk.map((a) => (
                <div key={a.position} className={cn("rounded-md border-[3px] border-black p-2.5", a.borrower === "you" ? "bg-orange/30" : "bg-secondary")}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 font-bold">{a.position} · {a.collateral} <ChainBadge chain={a.chain} /></span>
                    <Badge variant={a.health < 1.05 ? "destructive" : "orange"}>HF {a.health.toFixed(2)}</Badge>
                  </div>
                  <div className="mt-1 flex justify-between text-xs font-semibold text-muted-foreground">
                    <span>{a.borrower === "you" ? "Your position" : a.borrower} · debt {usd(a.debtUsdc, 0)}</span>
                    <span>−{a.dropToLiquidationPct}% to liq.</span>
                  </div>
                  <Progress value={Math.min(100, (1 / a.health) * 100)} className="mt-1.5 h-2" indicatorClassName={a.health < 1.05 ? "bg-red" : "bg-orange"} />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="bg-black text-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-yellow"><Bot className="size-5" strokeWidth={2.5} /> Liquidation bots</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {liquidationBots.map((b) => (
                <div key={b.id} className="flex items-center justify-between rounded-sm border-2 border-white/80 px-2 py-1.5 text-xs font-bold">
                  <span className="font-mono">{b.id}</span>
                  <span>{b.chain}</span>
                  <span>{b.liquidations24h} / 24h</span>
                  <span className="text-lime">{b.avgLatencyMs}ms</span>
                </div>
              ))}
              <p className="pt-1 text-[11px] font-semibold text-white/70">Target: sweep up to 500,000 underwater positions in a single block.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
