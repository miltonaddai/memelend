import { useState } from "react"
import { Link } from "react-router-dom"
import { AlertTriangle, Plus, Repeat } from "lucide-react"

import { cn, compact, price as fmtPrice, usd } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { activity, positions, type Position } from "@/data/positions"
import { markets } from "@/data/markets"
import { myLending } from "@/data/pools"
import { ChainBadge, PageHeader, StatTile, TokenIcon, healthTone } from "@/components/shared"
import { HealthGauge } from "@/components/HealthGauge"

type Action = "Repay" | "Add collateral" | "Withdraw" | "Borrow more"

export default function Dashboard() {
  const [dialog, setDialog] = useState<{ pos: Position; action: Action } | null>(null)

  const collateral = positions.reduce((s, p) => s + p.collateralUsd, 0)
  const debt = positions.reduce((s, p) => s + p.borrowedUsdc, 0)
  const weightedThreshold = positions.reduce((s, p) => s + p.collateralUsd * p.liquidationThreshold, 0) / collateral
  const overallHealth = (weightedThreshold / 100) * collateral / debt
  const atRiskCount = positions.filter((p) => p.healthFactor < 1.3).length
  const lent = myLending.reduce((s, l) => s + l.deposited, 0)

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader
        title="Dashboard"
        subtitle="Your borrowing positions, lending deposits and activity across Robinhood Chain, Solana and Base."
        actions={
          <>
            <Button variant="outline"><Repeat strokeWidth={3} /> Bridge assets</Button>
            <Button asChild><Link to="/borrow"><Plus strokeWidth={3} /> New position</Link></Button>
          </>
        }
      />

      {atRiskCount > 0 && (
        <div className="mx-6 mt-5 flex flex-wrap items-center gap-3 rounded-md border-[3px] border-black bg-orange p-3 shadow-[4px_4px_0_0_var(--shadow)]">
          <AlertTriangle className="size-6" strokeWidth={2.5} />
          <span className="font-bold uppercase">{atRiskCount} position{atRiskCount > 1 ? "s" : ""} below health 1.30</span>
          <span className="text-sm font-semibold">POPCAT dropped 6.4% today. Repay or add collateral to avoid a liquidation sweep.</span>
          <Button size="sm" variant="ink" className="ml-auto" onClick={() => setDialog({ pos: positions[4], action: "Repay" })}>Fix POPCAT</Button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 px-6 pt-5 xl:grid-cols-4">
        <StatTile label="Collateral value" value={usd(collateral, 0)} tone="yellow" hint={`${positions.length} open positions`} />
        <StatTile label="Total debt" value={usd(debt, 0)} hint="USDC · avg APR 10.9%" />
        <StatTile label="Net worth (borrow)" value={usd(collateral - debt, 0)} tone="lime" hint={`+ ${usd(lent, 0)} lent`} />
        <StatTile label="Positions at risk" value={atRiskCount} tone={atRiskCount ? "orange" : "white"} hint="Health factor < 1.30" />
      </div>

      <div className="grid grid-cols-1 gap-5 px-6 py-5 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <Tabs defaultValue="positions">
            <TabsList>
              <TabsTrigger value="positions">Borrow positions</TabsTrigger>
              <TabsTrigger value="lending">Lending</TabsTrigger>
              <TabsTrigger value="activity">Activity</TabsTrigger>
            </TabsList>

            <TabsContent value="positions">
              <div className="grid gap-4 2xl:grid-cols-2">
                {positions.map((p) => {
                  const m = markets.find((x) => x.symbol === p.collateralSymbol)!
                  const tone = healthTone(p.healthFactor)
                  return (
                    <Card key={p.id} className={cn("gap-3", p.healthFactor < 1.05 && "bg-red/10")}>
                      <CardHeader className="flex-row items-center justify-between">
                        <div className="flex items-center gap-3">
                          <TokenIcon symbol={p.collateralSymbol} color={m.color} />
                          <div>
                            <CardTitle className="text-lg">{p.collateralSymbol} / USDC</CardTitle>
                            <div className="mt-1 flex items-center gap-2 text-xs font-bold text-muted-foreground">
                              {p.id} · opened {p.openedAt} <ChainBadge chain={p.collateralChain} />
                            </div>
                          </div>
                        </div>
                        <Badge variant={tone.variant}>HF {p.healthFactor.toFixed(2)} · {tone.label}</Badge>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="grid grid-cols-4 gap-2 text-sm">
                          {[
                            ["Collateral", `${compact(p.collateralAmount)} `, usd(p.collateralUsd, 0)],
                            ["Debt", `${usd(p.borrowedUsdc, 0)}`, "USDC"],
                            ["LTV", `${p.ltv.toFixed(1)}%`, `max ${p.liquidationThreshold}%`],
                            ["Liq. price", fmtPrice(p.liquidationPrice), `now ${fmtPrice(p.currentPrice)}`],
                          ].map(([k, v, s]) => (
                            <div key={k} className="rounded-sm border-2 border-black bg-secondary px-2 py-1.5">
                              <div className="text-[10px] font-bold uppercase text-muted-foreground">{k}</div>
                              <div className="font-bold tabular-nums">{v}</div>
                              <div className="text-[10px] font-semibold text-muted-foreground">{s}</div>
                            </div>
                          ))}
                        </div>
                        {/* LTV bar vs threshold */}
                        <div>
                          <div className="relative h-4 w-full overflow-hidden rounded-sm border-2 border-black bg-white">
                            <div className="h-full border-r-2 border-black" style={{ width: `${(p.ltv / 50) * 100}%`, backgroundColor: tone.color }} />
                            <div className="absolute top-0 h-full w-[3px] bg-black" style={{ left: `${(m.ltv / 50) * 100}%` }} title="Max LTV" />
                            <div className="absolute top-0 h-full w-[3px] bg-red" style={{ left: `${(p.liquidationThreshold / 50) * 100}%` }} title="Liquidation" />
                          </div>
                          <div className="mt-1 flex justify-between text-[10px] font-bold uppercase text-muted-foreground">
                            <span>0%</span><span>Max borrow {m.ltv}%</span><span>Liq. {p.liquidationThreshold}%</span><span>50%</span>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant={p.healthFactor < 1.3 ? "destructive" : "default"} onClick={() => setDialog({ pos: p, action: "Repay" })}>Repay</Button>
                          <Button size="sm" variant="lime" onClick={() => setDialog({ pos: p, action: "Add collateral" })}>Add collateral</Button>
                          <Button size="sm" variant="outline" onClick={() => setDialog({ pos: p, action: "Borrow more" })}>Borrow more</Button>
                          <Button size="sm" variant="outline" onClick={() => setDialog({ pos: p, action: "Withdraw" })}>Withdraw</Button>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </TabsContent>

            <TabsContent value="lending">
              <div className="overflow-hidden rounded-md border-[3px] border-black bg-white shadow-[4px_4px_0_0_var(--shadow)]">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-black"><TableHead>Pool</TableHead><TableHead>Deposited</TableHead><TableHead>Earned</TableHead><TableHead>APY</TableHead><TableHead /></TableRow>
                  </TableHeader>
                  <TableBody>
                    {myLending.map((l) => (
                      <TableRow key={l.pool}>
                        <TableCell className="font-bold">{l.pool}</TableCell>
                        <TableCell>{usd(l.deposited)}</TableCell>
                        <TableCell className="text-lime" style={{ WebkitTextStroke: "0.4px #000" }}>+{usd(l.earned)}</TableCell>
                        <TableCell>{l.apy}%</TableCell>
                        <TableCell className="text-right"><Button size="sm" variant="outline">Manage</Button></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="activity">
              <div className="overflow-hidden rounded-md border-[3px] border-black bg-white shadow-[4px_4px_0_0_var(--shadow)]">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-black"><TableHead>When</TableHead><TableHead>Type</TableHead><TableHead>Asset</TableHead><TableHead>Amount</TableHead><TableHead>USD</TableHead><TableHead>Tx</TableHead></TableRow>
                  </TableHeader>
                  <TableBody>
                    {activity.map((a) => (
                      <TableRow key={a.tx}>
                        <TableCell>{a.time}</TableCell>
                        <TableCell><Badge variant={a.type === "Borrow" ? "orange" : a.type === "Repay" ? "lime" : "outline"}>{a.type}</Badge></TableCell>
                        <TableCell>{a.asset}</TableCell>
                        <TableCell className="tabular-nums">{a.amount}</TableCell>
                        <TableCell className="tabular-nums">{usd(a.usd)}</TableCell>
                        <TableCell className="font-mono text-xs">{a.tx}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <div className="flex flex-col gap-5">
          <Card className="bg-paper">
            <CardHeader><CardTitle className="text-base">Overall health</CardTitle></CardHeader>
            <CardContent>
              <HealthGauge value={Math.min(3, overallHealth)} size={260} className="mx-auto" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">Collateral mix</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <div className="flex h-6 w-full overflow-hidden rounded-sm border-[3px] border-black">
                {positions.map((p) => {
                  const m = markets.find((x) => x.symbol === p.collateralSymbol)!
                  return <div key={p.id} className="h-full border-r-2 border-black last:border-r-0" style={{ width: `${(p.collateralUsd / collateral) * 100}%`, backgroundColor: m.color }} />
                })}
              </div>
              {positions.map((p) => {
                const m = markets.find((x) => x.symbol === p.collateralSymbol)!
                return (
                  <div key={p.id} className="flex items-center justify-between text-sm font-semibold">
                    <span className="flex items-center gap-2"><span className="size-3 border-2 border-black" style={{ backgroundColor: m.color }} />{p.collateralSymbol}</span>
                    <span className="tabular-nums">{((p.collateralUsd / collateral) * 100).toFixed(1)}%</span>
                  </div>
                )
              })}
            </CardContent>
          </Card>
          <Card className="bg-black text-white">
            <CardHeader><CardTitle className="text-base text-yellow">Borrow power</CardTitle></CardHeader>
            <CardContent>
              <div className="font-display text-3xl">{usd(Math.max(0, positions.reduce((s, p) => s + (p.collateralUsd * markets.find((m) => m.symbol === p.collateralSymbol)!.ltv) / 100 - p.borrowedUsdc, 0)), 0)}</div>
              <p className="mt-1 text-xs font-semibold text-white/70">Remaining USDC you can borrow across positions.</p>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={!!dialog} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent>
          {dialog && (
            <>
              <DialogHeader>
                <DialogTitle>{dialog.action} · {dialog.pos.collateralSymbol}</DialogTitle>
                <DialogDescription>{dialog.pos.id} · health {dialog.pos.healthFactor.toFixed(2)} · debt {usd(dialog.pos.borrowedUsdc)}</DialogDescription>
              </DialogHeader>
              <div className="space-y-2">
                <Label>Amount {dialog.action === "Repay" || dialog.action === "Borrow more" ? "(USDC)" : `(${dialog.pos.collateralSymbol})`}</Label>
                <Input placeholder="0.00" className="h-14 font-display text-2xl" />
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm font-semibold">
                <div className="rounded-sm border-2 border-black bg-secondary p-2">Health now<br /><span className="font-display text-xl">{dialog.pos.healthFactor.toFixed(2)}</span></div>
                <div className="rounded-sm border-2 border-black bg-lime p-2">Health after (est.)<br /><span className="font-display text-xl">{(dialog.pos.healthFactor * 1.2).toFixed(2)}</span></div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDialog(null)}>Cancel</Button>
                <Button variant="lime">Confirm {dialog.action}</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
