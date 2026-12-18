import { useState } from "react"
import { ShieldCheck } from "lucide-react"

import { cn, compact, usd } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { myLending, pools, type Pool, type PoolTier } from "@/data/pools"
import { PageHeader, StatTile } from "@/components/shared"

const tierStyle: Record<PoolTier, { bg: string; badge: "lime" | "default" | "orange"; desc: string }> = {
  Prime: { bg: "bg-lime", badge: "lime", desc: "Blue-chip memes only (risk score ≥ 75)" },
  Standard: { bg: "bg-yellow", badge: "default", desc: "Established memes (risk score 50–74)" },
  Degen: { bg: "bg-orange", badge: "orange", desc: "New coins (risk score 30–49) · higher yield, higher risk" },
}

function Sparkline({ data, className }: { data: number[]; className?: string }) {
  const min = Math.min(...data)
  const max = Math.max(...data)
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 120},${36 - ((v - min) / (max - min || 1)) * 30}`).join(" ")
  return (
    <svg viewBox="0 0 120 40" className={cn("h-10 w-full", className)}>
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="miter" />
    </svg>
  )
}

export default function Earn() {
  const [selected, setSelected] = useState<Pool | null>(null)
  const [tier, setTier] = useState<"All" | PoolTier>("All")
  const totalTvl = pools.reduce((s, p) => s + p.tvlUsd, 0)
  const lent = myLending.reduce((s, l) => s + l.deposited, 0)
  const earned = myLending.reduce((s, l) => s + l.earned, 0)
  const visible = pools.filter((p) => tier === "All" || p.tier === tier)

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader
        title="Earn · Lender Pools"
        subtitle="Supply USDC to isolated stablecoin pools by risk tier. Each pool only lends against its own collateral list, so losses never spill across tiers."
        actions={
          <>
            {(["All", "Prime", "Standard", "Degen"] as const).map((t) => (
              <Button key={t} size="sm" variant={tier === t ? "ink" : "outline"} onClick={() => setTier(t)}>{t}</Button>
            ))}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 px-4 sm:px-6 pt-5 xl:grid-cols-4">
        <StatTile label="Pool TVL" value={compact(totalTvl, "$")} tone="yellow" hint={`${pools.length} isolated USDC pools`} />
        <StatTile label="Your deposits" value={usd(lent)} hint={`${myLending.length} pools`} />
        <StatTile label="Interest earned" value={usd(earned)} tone="lime" hint="Since first deposit" />
        <StatTile label="Avg. supply APY" value={`${(pools.reduce((s, p) => s + p.supplyApy * p.tvlUsd, 0) / totalTvl).toFixed(1)}%`} hint="TVL-weighted, variable" />
      </div>

      <div className="grid grid-cols-1 gap-5 px-4 sm:px-6 py-5 md:grid-cols-2 2xl:grid-cols-4">
        {visible.map((p) => {
          const s = tierStyle[p.tier]
          return (
            <Card key={p.id} className="gap-0 overflow-hidden py-0">
              <div className={cn("flex items-center justify-between border-b-[3px] border-black px-5 py-3", s.bg)}>
                <div>
                  <div className="font-display text-lg uppercase leading-none">{p.name}</div>
                  <div className="mt-1 text-[11px] font-bold">{s.desc}</div>
                </div>
                <Badge variant="ink">{p.tier}</Badge>
              </div>
              <CardContent className="space-y-4 py-4">
                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Supply APY</div>
                    <div className="font-display text-3xl sm:text-4xl">{p.supplyApy.toFixed(1)}%</div>
                  </div>
                  <div className="w-28 text-right">
                    <Sparkline data={p.apyHistory} />
                    <div className="text-[10px] font-bold uppercase text-muted-foreground">12-week APY</div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {p.collateralAccepted.map((c) => (
                    <Badge key={c} variant="outline">{c}</Badge>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2 text-sm font-semibold">
                  <div className="rounded-sm border-2 border-black bg-secondary px-2 py-1.5"><div className="text-[10px] uppercase text-muted-foreground">Pool size</div>{compact(p.tvlUsd, "$")}</div>
                  <div className="rounded-sm border-2 border-black bg-secondary px-2 py-1.5"><div className="text-[10px] uppercase text-muted-foreground">Borrow APR</div>{p.borrowApr}%</div>
                  <div className="rounded-sm border-2 border-black bg-secondary px-2 py-1.5"><div className="text-[10px] uppercase text-muted-foreground">Max LTV</div>{p.maxLtvOffered}%</div>
                  <div className="rounded-sm border-2 border-black bg-secondary px-2 py-1.5"><div className="text-[10px] uppercase text-muted-foreground">Lenders</div>{p.lenders.toLocaleString()}</div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] font-bold uppercase"><span>Utilization</span><span>{p.utilization}%</span></div>
                  <Progress value={p.utilization} className="mt-1" indicatorClassName={p.utilization > 80 ? "bg-orange" : "bg-yellow"} />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-bold uppercase"><span>Cap</span><span>{compact(p.tvlUsd, "$")} / {compact(p.capUsd, "$")}</span></div>
                  <Progress value={(p.tvlUsd / p.capUsd) * 100} className="mt-1" indicatorClassName="bg-lime" />
                </div>

                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-1"><ShieldCheck className="size-4" strokeWidth={3} /> Bad debt</span>
                  <span className={p.badDebtUsd ? "text-red" : ""}>{usd(p.badDebtUsd, 0)}</span>
                </div>

                <Button className="w-full" variant={p.tier === "Degen" ? "orange" : "default"} onClick={() => setSelected(p)}>Supply USDC</Button>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="px-4 sm:px-6 pb-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Your lending</CardTitle></CardHeader>
          <CardContent>
            <Tabs defaultValue="deposit">
              <TabsList>
                <TabsTrigger value="deposit">Positions</TabsTrigger>
                <TabsTrigger value="how">How isolation works</TabsTrigger>
              </TabsList>
              <TabsContent value="deposit" className="grid gap-3 md:grid-cols-2">
                {myLending.map((l) => (
                  <div key={l.pool} className="flex items-center justify-between rounded-md border-[3px] border-black bg-secondary p-3">
                    <div>
                      <div className="font-bold uppercase">{l.pool}</div>
                      <div className="text-xs font-semibold text-muted-foreground">{usd(l.deposited)} deposited · {l.apy}% APY</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-display text-lg text-lime" style={{ WebkitTextStroke: "0.5px #000" }}>+{usd(l.earned)}</span>
                      <Button size="sm" variant="outline">Withdraw</Button>
                    </div>
                  </div>
                ))}
              </TabsContent>
              <TabsContent value="how" className="grid gap-3 text-sm font-semibold md:grid-cols-3">
                <div className="rounded-md border-[3px] border-black bg-lime p-3">Prime pools accept only blue-chip memes at up to 25% LTV.</div>
                <div className="rounded-md border-[3px] border-black bg-yellow p-3">Standard pools accept established memes at up to 20% LTV.</div>
                <div className="rounded-md border-[3px] border-black bg-orange p-3">Degen pools accept new coins at up to 10% LTV and pay higher variable APY.</div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent>
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>Supply to {selected.name}</DialogTitle>
                <DialogDescription>Variable APY {selected.supplyApy}% · withdraw anytime subject to utilization.</DialogDescription>
              </DialogHeader>
              <div className="space-y-2">
                <Label>Amount (USDC)</Label>
                <Input placeholder="0.00" className="h-14 font-display text-2xl" />
                <div className="text-xs font-bold text-muted-foreground">Wallet balance 8,420.55 USDC</div>
              </div>
              <div className="rounded-md border-[3px] border-black bg-secondary p-3 text-sm font-semibold">
                Est. earnings / year: <span className="font-display">$—</span>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setSelected(null)}>Cancel</Button>
                <Button variant="lime">Supply</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
