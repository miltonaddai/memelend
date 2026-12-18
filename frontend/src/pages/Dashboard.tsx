import { useState } from "react"
import { Link } from "react-router-dom"
import { AlertTriangle, Check, FlaskConical, Fuel, Loader2, Plus, Repeat, Wallet } from "lucide-react"

import { cn, compact, price as fmtPrice, usd } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { activity, positions as demoPositions, type Position } from "@/data/positions"
import { markets } from "@/data/markets"
import { myLending } from "@/data/pools"
import { ChainBadge, PageHeader, StatTile, TokenIcon, healthTone, themed } from "@/components/shared"
import { HealthGauge } from "@/components/HealthGauge"
import { useWallet } from "@/lib/wallet/WalletContext"
import { useSimPortfolio } from "@/lib/wallet/useSimPortfolio"
import { CHAINS } from "@/lib/wallet/chains"
import { shortAddress } from "@/lib/wallet/encoding"
import { LedgerError, addCollateral, borrowMore, repay, tokenBalance, USDC, withdraw } from "@/lib/wallet/ledger"

type Action = "Repay" | "Add collateral" | "Withdraw" | "Borrow more"

function healthAfter(p: Position, action: Action, a: number) {
  const amount = action === "Add collateral" ? p.collateralAmount + a : action === "Withdraw" ? Math.max(0, p.collateralAmount - a) : p.collateralAmount
  const debt = action === "Repay" ? Math.max(0, p.borrowedUsdc - a) : action === "Borrow more" ? p.borrowedUsdc + a : p.borrowedUsdc
  if (debt <= 0) return Infinity
  return (amount * p.currentPrice * p.liquidationThreshold) / 100 / debt
}

const fmtHf = (h: number) => (!Number.isFinite(h) || h > 90 ? "∞" : h.toFixed(2))

export default function Dashboard() {
  const [dialog, setDialog] = useState<{ pos: Position; action: Action } | null>(null)
  const [actionAmount, setActionAmount] = useState("")
  const [actionState, setActionState] = useState<{ loading?: boolean; error?: string; tx?: string }>({})
  const wallet = useWallet()
  const pf = useSimPortfolio()
  const live = pf.live
  const positions: Position[] = live ? pf.positions : demoPositions

  const collateral = positions.reduce((s, p) => s + p.collateralUsd, 0)
  const debt = positions.reduce((s, p) => s + p.borrowedUsdc, 0)
  const weightedThreshold = collateral > 0 ? positions.reduce((s, p) => s + p.collateralUsd * p.liquidationThreshold, 0) / collateral : 0
  const overallHealth = debt > 0 ? ((weightedThreshold / 100) * collateral) / debt : 3
  const atRisk = positions.filter((p) => p.healthFactor < 1.3)
  const atRiskCount = atRisk.length
  const lent = live ? 0 : myLending.reduce((s, l) => s + l.deposited, 0)
  const borrowPower = live
    ? pf.borrowPower
    : Math.max(0, positions.reduce((s, p) => s + (p.collateralUsd * markets.find((m) => m.symbol === p.collateralSymbol)!.ltv) / 100 - p.borrowedUsdc, 0))

  const openAction = (pos: Position, action: Action) => {
    setActionAmount("")
    setActionState({})
    setDialog({ pos, action })
  }

  /** What the user can spend for the open dialog's action (simulated wallets only). */
  const available = (() => {
    if (!dialog || !live) return undefined
    const sp = pf.simPositions.find((p) => p.id === dialog.pos.id)
    if (!sp) return undefined
    if (dialog.action === "Repay") return { amount: Math.min(tokenBalance("robinhood", sp.owner, USDC), sp.debt), symbol: USDC, label: "USDC balance (capped at debt)" }
    if (dialog.action === "Add collateral") return { amount: tokenBalance(sp.collateralChain, sp.collateralAddress, sp.symbol), symbol: sp.symbol, label: "Wallet balance" }
    if (dialog.action === "Withdraw") return { amount: sp.amount, symbol: sp.symbol, label: "Deposited" }
    const m = markets.find((x) => x.symbol === sp.symbol)!
    return { amount: Math.max(0, Math.floor(((sp.amount * dialog.pos.currentPrice * m.ltv) / 100 - sp.debt) * 100) / 100), symbol: USDC, label: "Borrowable" }
  })()

  const confirmAction = () => {
    if (!dialog) return
    if (!live) return setDialog(null)
    const a = Number(actionAmount)
    setActionState({ loading: true })
    try {
      const fn = { Repay: repay, "Borrow more": borrowMore, "Add collateral": addCollateral, Withdraw: withdraw }[dialog.action]
      const res = fn(dialog.pos.id, a)
      setActionState({ tx: res.tx })
    } catch (e) {
      setActionState({ error: e instanceof LedgerError ? e.message : (e as Error).message })
    }
  }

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

      {live ? (
        <div className="mx-4 sm:mx-6 mt-5 flex flex-wrap items-center gap-3 rounded-md border-[3px] border-black bg-orange p-3 shadow-[4px_4px_0_0_var(--shadow)]">
          <FlaskConical className="size-6" strokeWidth={2.5} />
          <span className="font-bold uppercase">Test mode · live simulated portfolio</span>
          <span className="min-w-0 text-sm font-semibold break-words">
            {pf.holdings.map((h) => `${h.walletName} on ${CHAINS[h.chain].label} (${shortAddress(h.address)})`).join(" · ")}
          </span>
        </div>
      ) : (
        <div className="mx-4 sm:mx-6 mt-5 flex flex-wrap items-center gap-3 rounded-md border-[3px] border-dashed border-black bg-white p-3">
          <Wallet className="size-5" strokeWidth={2.5} />
          <span className="text-sm font-bold">Demo data.</span>
          <span className="text-sm font-semibold text-muted-foreground">
            {wallet.testMode ? "Connect a simulated wallet to see your own live portfolio." : "Turn on test mode and connect a simulated wallet to trade with your own balances."}
          </span>
          <Button size="sm" variant="ink" className="ml-auto" onClick={() => wallet.openConnect("robinhood")}>
            Connect wallet
          </Button>
        </div>
      )}

      {atRiskCount > 0 && (
        <div className="mx-4 sm:mx-6 mt-5 flex flex-wrap items-center gap-3 rounded-md border-[3px] border-black bg-orange p-3 shadow-[4px_4px_0_0_var(--shadow)]">
          <AlertTriangle className="size-6" strokeWidth={2.5} />
          <span className="font-bold uppercase">{atRiskCount} position{atRiskCount > 1 ? "s" : ""} below health 1.30</span>
          <span className="text-sm font-semibold">Repay or add collateral to avoid a liquidation sweep.</span>
          <Button size="sm" variant="ink" className="ml-auto" onClick={() => openAction(atRisk[0], "Repay")}>Fix {atRisk[0].collateralSymbol}</Button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 px-4 sm:px-6 pt-5 xl:grid-cols-4">
        <StatTile label="Collateral value" value={usd(collateral, 0)} tone="yellow" hint={`${positions.length} open positions`} />
        <StatTile label="Total debt" value={usd(debt, 0)} hint={debt > 0 ? `USDC · avg APR ${(positions.reduce((s, p) => s + p.apr * p.borrowedUsdc, 0) / debt).toFixed(1)}%` : "USDC"} />
        <StatTile label="Net worth (borrow)" value={usd(collateral - debt, 0)} tone="lime" hint={live ? `+ ${usd(pf.walletUsd, 0)} in wallets` : `+ ${usd(lent, 0)} lent`} />
        <StatTile label="Positions at risk" value={atRiskCount} tone={atRiskCount ? "orange" : "white"} hint="Health factor < 1.30" />
      </div>

      <div className="grid grid-cols-1 gap-5 px-4 sm:px-6 py-5 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <Tabs defaultValue="positions">
            <TabsList>
              <TabsTrigger value="positions">Borrow positions</TabsTrigger>
              <TabsTrigger value="lending">Lending</TabsTrigger>
              <TabsTrigger value="activity">Activity</TabsTrigger>
            </TabsList>

            <TabsContent value="positions">
              {positions.length === 0 && (
                <Card className="items-center gap-3 py-10 text-center">
                  <div className="font-display text-xl uppercase">No positions yet</div>
                  <p className="text-sm font-semibold text-muted-foreground">Deposit collateral from your simulated wallet and borrow USDC.</p>
                  <Button asChild><Link to="/borrow"><Plus strokeWidth={3} /> Open a position</Link></Button>
                </Card>
              )}
              <div className="grid gap-4 2xl:grid-cols-2">
                {positions.map((p) => {
                  const m = markets.find((x) => x.symbol === p.collateralSymbol)!
                  const tone = healthTone(p.healthFactor)
                  return (
                    <Card key={p.id} className={cn("gap-3", p.healthFactor < 1.05 && "bg-red/10")}>
                      <CardHeader className="flex-row flex-wrap gap-2 items-center justify-between">
                        <div className="flex min-w-0 items-center gap-3">
                          <TokenIcon symbol={p.collateralSymbol} color={m.color} />
                          <div className="min-w-0">
                            <CardTitle className="text-lg"><Link to={`/markets/${p.collateralSymbol}`} className="hover:underline">{p.collateralSymbol} / USDC</Link></CardTitle>
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-muted-foreground">
                              {p.id} · opened {p.openedAt} <ChainBadge chain={p.collateralChain} />
                              {live && <Badge variant="orange" className="text-[9px]">Sim</Badge>}
                            </div>
                          </div>
                        </div>
                        <Badge variant={tone.variant}>HF {p.healthFactor.toFixed(2)} · {tone.label}</Badge>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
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
                            <div className="absolute top-0 h-full w-[3px] bg-foreground" style={{ left: `${(m.ltv / 50) * 100}%` }} title="Max LTV" />
                            <div className="absolute top-0 h-full w-[3px] bg-red" style={{ left: `${(p.liquidationThreshold / 50) * 100}%` }} title="Liquidation" />
                          </div>
                          <div className="mt-1 flex justify-between text-[10px] font-bold uppercase text-muted-foreground">
                            <span>0%</span><span>Max borrow {m.ltv}%</span><span>Liq. {p.liquidationThreshold}%</span><span>50%</span>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant={p.healthFactor < 1.3 ? "destructive" : "default"} onClick={() => openAction(p, "Repay")}>Repay</Button>
                          <Button size="sm" variant="lime" onClick={() => openAction(p, "Add collateral")}>Add collateral</Button>
                          <Button size="sm" variant="outline" onClick={() => openAction(p, "Borrow more")}>Borrow more</Button>
                          <Button size="sm" variant="outline" onClick={() => openAction(p, "Withdraw")}>Withdraw</Button>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </TabsContent>

            <TabsContent value="lending">
              {live ? (
                <Card className="items-center gap-3 py-10 text-center">
                  <div className="font-display text-xl uppercase">No lending deposits</div>
                  <p className="text-sm font-semibold text-muted-foreground">Supplying USDC to pools isn't simulated yet. Your borrow positions are.</p>
                  <Button variant="outline" asChild><Link to="/earn">Browse pools</Link></Button>
                </Card>
              ) : (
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
              )}
            </TabsContent>

            <TabsContent value="activity">
              <div className="overflow-hidden rounded-md border-[3px] border-black bg-white shadow-[4px_4px_0_0_var(--shadow)]">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-black"><TableHead>When</TableHead><TableHead>Type</TableHead><TableHead>Asset</TableHead><TableHead>Amount</TableHead><TableHead>USD</TableHead><TableHead>Tx</TableHead></TableRow>
                  </TableHeader>
                  <TableBody>
                    {live && pf.activity.length === 0 && (
                      <TableRow><TableCell colSpan={6} className="py-6 text-center font-semibold text-muted-foreground">No activity yet</TableCell></TableRow>
                    )}
                    {live && pf.activity.map((a) => (
                      <TableRow key={a.id}>
                        <TableCell>{new Date(a.time).toLocaleTimeString()}</TableCell>
                        <TableCell><Badge variant={a.type.startsWith("Borrow") ? "orange" : a.type === "Repay" ? "lime" : a.type === "Fund" ? "ink" : a.type === "Buy" ? "lime" : a.type === "Sell" ? "orange" : "outline"}>{a.type}</Badge></TableCell>
                        <TableCell><span className="flex items-center gap-1.5">{a.asset} <ChainBadge chain={CHAINS[a.chain].appChain} className="text-[9px]" /></span></TableCell>
                        <TableCell className="tabular-nums">{a.amount.toLocaleString(undefined, { maximumFractionDigits: 6 })}</TableCell>
                        <TableCell className="tabular-nums">{usd(a.usd)}{a.gas > 0 && <span className="ml-1.5 text-[10px] text-muted-foreground">⛽ {a.gas} {CHAINS[a.chain].nativeCurrency.symbol}</span>}</TableCell>
                        <TableCell className="font-mono text-xs">{shortAddress(a.tx, 6)}</TableCell>
                      </TableRow>
                    ))}
                    {!live && activity.map((a) => (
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
          {live && (
            <Card>
              <CardHeader><CardTitle className="text-base">Wallet balances</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {pf.holdings.map((h) => {
                  const native = CHAINS[h.chain].nativeCurrency.symbol
                  const held = Object.entries(h.account.tokens).filter(([, v]) => v > 0)
                  return (
                    <div key={h.chain} className="space-y-1 rounded-sm border-2 border-black bg-secondary p-2">
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase">
                        <span>{CHAINS[h.chain].label} · {h.walletName}</span>
                        <span className="tabular-nums">{usd(h.tokensUsd + h.nativeUsd, 0)}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="flex items-center gap-1"><Fuel className="size-3.5" strokeWidth={3} /> {native} (gas)</span>
                        <span className="tabular-nums">{+h.account.native.toFixed(6)}</span>
                      </div>
                      {held.map(([sym, v]) => (
                        <div key={sym} className="flex items-center justify-between text-xs font-semibold">
                          <span>{sym}</span>
                          <span className="tabular-nums">{v.toLocaleString(undefined, { maximumFractionDigits: 4 })}</span>
                        </div>
                      ))}
                    </div>
                  )
                })}
                <Button variant="outline" size="sm" className="w-full" onClick={() => wallet.openConnect(pf.holdings[0]?.chain)}>Edit balances</Button>
              </CardContent>
            </Card>
          )}
          <Card className="bg-paper">
            <CardHeader><CardTitle className="text-base">Overall health</CardTitle></CardHeader>
            <CardContent>
              <HealthGauge value={Math.min(3, overallHealth)} size={260} className="mx-auto" />
            </CardContent>
          </Card>
          {positions.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="text-base">Collateral mix</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <div className="flex h-6 w-full overflow-hidden rounded-sm border-[3px] border-black">
                {positions.map((p) => {
                  const m = markets.find((x) => x.symbol === p.collateralSymbol)!
                  return <div key={p.id} className="h-full border-r-2 border-black last:border-r-0" style={{ width: `${(p.collateralUsd / collateral) * 100}%`, backgroundColor: themed(m.color) }} />
                })}
              </div>
              {positions.map((p) => {
                const m = markets.find((x) => x.symbol === p.collateralSymbol)!
                return (
                  <div key={p.id} className="flex items-center justify-between text-sm font-semibold">
                    <span className="flex items-center gap-2"><span className="size-3 border-2 border-black" style={{ backgroundColor: themed(m.color) }} />{p.collateralSymbol}</span>
                    <span className="tabular-nums">{((p.collateralUsd / collateral) * 100).toFixed(1)}%</span>
                  </div>
                )
              })}
            </CardContent>
          </Card>
          )}
          <Card className="bg-black text-white">
            <CardHeader><CardTitle className="text-base text-yellow">Borrow power</CardTitle></CardHeader>
            <CardContent>
              <div className="font-display text-3xl">{usd(borrowPower, 0)}</div>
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
                <div className="flex items-center justify-between">
                  <Label>Amount {dialog.action === "Repay" || dialog.action === "Borrow more" ? "(USDC)" : `(${dialog.pos.collateralSymbol})`}</Label>
                  {available && (
                    <button type="button" className="text-xs font-bold underline underline-offset-2" onClick={() => setActionAmount(String(available.amount))}>
                      {available.label}: {available.amount.toLocaleString(undefined, { maximumFractionDigits: 6 })} {available.symbol} · Max
                    </button>
                  )}
                </div>
                <Input
                  type="number"
                  min={0}
                  step="any"
                  placeholder="0.00"
                  value={actionAmount}
                  onChange={(e) => setActionAmount(e.target.value)}
                  disabled={!!actionState.tx}
                  className="h-14 font-display text-2xl"
                />
              </div>
              {(() => {
                const after = healthAfter(dialog.pos, dialog.action, Number(actionAmount) || 0)
                const tone = healthTone(Number.isFinite(after) ? after : 99)
                return (
                  <div className="grid grid-cols-2 gap-3 text-sm font-semibold">
                    <div className="rounded-sm border-2 border-black bg-secondary p-2">Health now<br /><span className="font-display text-xl">{fmtHf(dialog.pos.healthFactor)}</span></div>
                    <div className="rounded-sm border-2 border-black p-2 text-black" style={{ backgroundColor: tone.color }}>Health after<br /><span className="font-display text-xl">{fmtHf(after)}</span></div>
                  </div>
                )
              })()}
              {!live && <p className="text-xs font-semibold text-muted-foreground">Demo position. Connect a simulated wallet in test mode to run this for real.</p>}
              {actionState.error && <div className="rounded-md border-[3px] border-black bg-red p-2 text-xs font-bold text-white">{actionState.error}</div>}
              {actionState.tx && (
                <div className="rounded-md border-[3px] border-black bg-lime p-2 text-xs font-bold">
                  {dialog.action} confirmed ✓ <span className="font-mono font-normal">tx {shortAddress(actionState.tx, 8)}</span>
                </div>
              )}
              <DialogFooter>
                <Button variant="outline" onClick={() => setDialog(null)}>{actionState.tx ? "Close" : "Cancel"}</Button>
                {!actionState.tx && (
                  <Button variant="lime" onClick={confirmAction} disabled={live && !(Number(actionAmount) > 0)}>
                    {actionState.loading ? <Loader2 className="animate-spin" strokeWidth={3} /> : <Check strokeWidth={3} />} Confirm {dialog.action}
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
