import { useEffect, useMemo, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { AlertTriangle, ArrowDown, ArrowRightLeft, Check, Info, Loader2, ShieldAlert, Wallet } from "lucide-react"

import { cn, compact, price as fmtPrice, usd } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { markets } from "@/data/markets"
import { ChainBadge, PageHeader, ScoreBar, TierBadge, TokenIcon, healthTone } from "@/components/shared"
import { HealthGauge } from "@/components/HealthGauge"
import { useWallet } from "@/lib/wallet/WalletContext"
import { CHAINS, chainFromApp } from "@/lib/wallet/chains"
import { shortAddress } from "@/lib/wallet/encoding"
import type { ChainId } from "@/lib/wallet/types"
import { GAS_PER_TX, LedgerError, openPosition, tokenBalance, useLedger } from "@/lib/wallet/ledger"

const walletBalances: Record<string, number> = {
  WIF: 61_500, BONK: 2_400_000_000, DEGEN: 5_100_000, HOODCAT: 240_000, POPCAT: 22_000, BRETT: 180_000,
}

export default function Borrow() {
  const [params] = useSearchParams()
  const wallet = useWallet()
  useLedger() // re-render when simulated balances change
  const eligible = markets.filter((m) => m.ltv > 0)
  const initial = eligible.find((m) => m.symbol === params.get("asset")) ?? eligible[1]

  /** Wallet balance of a collateral token: the simulated ledger in test mode, demo numbers otherwise. */
  const balanceOf = (sym: string) => {
    const mk = eligible.find((x) => x.symbol === sym)!
    const conn = wallet.connections[chainFromApp(mk.chain).id]
    if (conn?.simulated) return tokenBalance(conn.chain, conn.address, sym)
    return walletBalances[sym] ?? Math.round(50_000 / mk.price)
  }

  const [symbol, setSymbol] = useState(initial.symbol)
  const [amount, setAmount] = useState(() => {
    const conn = wallet.connections[chainFromApp(initial.chain).id]
    return conn?.simulated ? Math.floor(balanceOf(initial.symbol) * 0.65) : 40_000
  })
  const [borrowPct, setBorrowPct] = useState(60)
  const [autoRepay, setAutoRepay] = useState(false)

  const m = eligible.find((x) => x.symbol === symbol) ?? eligible[0]
  const balance = balanceOf(symbol)
  const overBalance = amount > balance + 1e-9

  // When a simulated wallet (re)connects on the collateral chain, start from 65% of its real balance.
  const collateralConn = wallet.connections[chainFromApp(m.chain).id]
  const simKey = collateralConn?.simulated ? `${collateralConn.chain}:${collateralConn.address}` : ""
  useEffect(() => {
    if (simKey) setAmount(Math.floor(balanceOf(symbol) * 0.65))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simKey])

  const calc = useMemo(() => {
    const collateralUsd = amount * m.price
    const maxBorrow = (collateralUsd * m.ltv) / 100
    const borrow = (maxBorrow * borrowPct) / 100
    const currentLtv = collateralUsd > 0 ? (borrow / collateralUsd) * 100 : 0
    const health = borrow > 0 ? (collateralUsd * m.liquidationThreshold) / 100 / borrow : Infinity
    const liqPrice = amount > 0 ? borrow / ((amount * m.liquidationThreshold) / 100) : 0
    const dropPct = m.price > 0 ? Math.max(0, (1 - liqPrice / m.price) * 100) : 0
    return { collateralUsd, maxBorrow, borrow, currentLtv, health, liqPrice, dropPct }
  }, [amount, borrowPct, m])

  const hf = Number.isFinite(calc.health) ? calc.health : 99

  const collateralChain = chainFromApp(m.chain).id
  const required: ChainId[] = collateralChain === "robinhood" ? ["robinhood"] : [collateralChain, "robinhood"]
  const missingChain = required.find((c) => !wallet.connections[c])
  const wrongChain = required.find((c) => wallet.isWrongNetwork(c))
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [signState, setSignState] = useState<{ loading?: boolean; error?: string; signature?: string; settled?: { id: string; tx: string } }>({})
  const simulated = required.every((c) => wallet.connections[c]?.simulated)

  const signAndConfirm = async () => {
    setSignState({ loading: true })
    try {
      const signature = await wallet.signMessage(
        collateralChain,
        `MemeLend position intent\nDeposit: ${amount} ${m.symbol} on ${m.chain}\nBorrow: ${calc.borrow.toFixed(2)} USDC to ${wallet.connections.robinhood?.address}\nNonce: ${Date.now()}`
      )
      if (!simulated) return setSignState({ signature })
      // Test mode: settle on the simulated ledger (lock collateral, pay gas, receive USDC).
      const res = openPosition({
        owner: wallet.connections.robinhood!.address,
        collateralChain,
        collateralAddress: wallet.connections[collateralChain]!.address,
        symbol: m.symbol,
        amount,
        borrow: Math.floor(calc.borrow * 100) / 100,
      })
      setSignState({ signature, settled: { id: res.position.id, tx: res.tx } })
    } catch (e) {
      setSignState({ error: e instanceof LedgerError ? `Simulated transaction failed: ${e.message}` : (e as Error).message })
    }
  }
  const tone = healthTone(hf)

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader
        title="Deposit & Borrow"
        subtitle="Lock memecoins as collateral and borrow USDC. Collateral from Solana and Base is bridged and settles on Robinhood Chain."
        actions={<Badge variant="ink">Step 1 of 2 · Configure</Badge>}
      />

      <div className="grid grid-cols-1 gap-5 px-4 sm:px-6 py-5 xl:grid-cols-[1.1fr_1fr_320px]">
        {/* Left: inputs */}
        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader className="flex-row flex-wrap gap-2 items-center justify-between">
              <CardTitle>1 · Deposit collateral</CardTitle>
              <ChainBadge chain={m.chain} />
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Collateral asset</Label>
                <Select value={symbol} onValueChange={(v) => { setSymbol(v); setAmount(Math.floor(balanceOf(v) * 0.65)) }}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {eligible.map((x) => (
                      <SelectItem key={x.symbol} value={x.symbol}>
                        {x.symbol} · {x.chain === "Robinhood" ? "RH Chain" : x.chain} · LTV {x.ltv}%
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="rounded-md border-[3px] border-black bg-secondary p-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="collateral-amount">Amount</Label>
                  <span className="flex items-center gap-1 text-xs font-bold">
                    <Wallet className="size-3.5" strokeWidth={3} /> Balance {balance.toLocaleString()} {symbol}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <Input
                    id="collateral-amount"
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))}
                    className="h-14 font-display text-2xl"
                  />
                  <div className="flex h-14 items-center gap-2 rounded-md border-[3px] border-black bg-white px-3">
                    <TokenIcon symbol={m.symbol} color={m.color} size="sm" />
                    <span className="font-bold">{m.symbol}</span>
                  </div>
                </div>
                {(overBalance || (balance === 0 && wallet.connections[collateralChain]?.simulated)) && (
                  <div className={cn("mt-2 rounded-sm border-2 border-black px-2 py-1 text-xs font-bold", overBalance ? "bg-red text-white" : "bg-yellow")}>
                    {overBalance ? `Exceeds your wallet balance of ${balance.toLocaleString()} ${m.symbol}` : `You don't hold any ${m.symbol} yet`}
                    {wallet.connections[collateralChain]?.simulated && (
                      <>
                        {" · "}
                        <Link to="/markets" className="underline underline-offset-2">Buy {m.symbol} on Markets</Link>
                      </>
                    )}
                  </div>
                )}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
                  <span>≈ {usd(calc.collateralUsd)}</span>
                  <div className="flex gap-1.5">
                    {[25, 50, 75, 100].map((p) => (
                      <Button key={p} size="sm" variant="outline" onClick={() => setAmount(p === 100 ? balance : Math.floor(balance * (p / 100)))}>
                        {p === 100 ? "Max" : `${p}%`}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>

              {m.chain !== "Robinhood" && (
                <div className="flex items-center gap-3 rounded-md border-[3px] border-dashed border-black bg-orange/20 p-3 text-sm font-semibold">
                  <ArrowRightLeft className="size-5 shrink-0" strokeWidth={2.5} />
                  Cross-chain: {m.symbol} on {m.chain} → MemeLend vault on Robinhood Chain. Relayer fee ≈ $0.42, ~{m.chain === "Solana" ? "20" : "45"}s.
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex justify-center">
            <div className="flex size-10 items-center justify-center rounded-sm border-[3px] border-black bg-yellow shadow-[3px_3px_0_0_var(--shadow)]">
              <ArrowDown strokeWidth={3} />
            </div>
          </div>

          <Card>
            <CardHeader className="flex-row flex-wrap gap-2 items-center justify-between">
              <CardTitle>2 · Borrow USDC</CardTitle>
              <Badge>Max LTV {m.ltv}%</Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-md border-[3px] border-black bg-secondary p-4">
                <div className="flex items-center justify-between">
                  <Label>Borrow amount</Label>
                  <span className="text-xs font-bold">Max {usd(calc.maxBorrow)}</span>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <div className="flex h-14 flex-1 items-center rounded-md border-[3px] border-black bg-white px-3 font-display text-2xl">
                    {calc.borrow.toLocaleString("en-US", { maximumFractionDigits: 2 })}
                  </div>
                  <div className="flex h-14 items-center gap-2 rounded-md border-[3px] border-black bg-lime px-3">
                    <div className="flex size-7 items-center justify-center rounded-sm border-2 border-black bg-white text-[10px] font-display">$</div>
                    <span className="font-bold">USDC</span>
                  </div>
                </div>
                <div className="mt-4">
                  <Slider value={[borrowPct]} onValueChange={(v) => setBorrowPct(v[0])} min={0} max={100} step={1} />
                  <div className="mt-2 flex justify-between text-[11px] font-bold uppercase">
                    <span>0%</span>
                    <span>{borrowPct}% of max</span>
                    <span>100% (max LTV)</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-md border-[3px] border-black bg-white p-3">
                <div>
                  <div className="text-sm font-bold uppercase">Auto-repay protection</div>
                  <div className="text-xs text-muted-foreground">Repay 20% of debt from your USDC balance if health falls below 1.15.</div>
                </div>
                <Switch checked={autoRepay} onCheckedChange={setAutoRepay} />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Middle: health */}
        <div className="flex flex-col gap-5">
          <Card className="bg-paper">
            <CardHeader className="flex-row flex-wrap gap-2 items-center justify-between">
              <CardTitle>Health factor</CardTitle>
              <Badge variant={tone.variant}>{tone.label}</Badge>
            </CardHeader>
            <CardContent>
              <HealthGauge value={hf > 3 ? 3 : hf} size={300} className="mx-auto" />
              {hf > 3 && <p className="mt-2 text-center text-xs font-bold uppercase">Actual: {hf > 90 ? "∞" : hf.toFixed(2)}</p>}

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-md border-[3px] border-black bg-white p-3">
                  <div className="text-[10px] font-bold uppercase tracking-widest">Current LTV</div>
                  <div className="font-display text-2xl">{calc.currentLtv.toFixed(1)}%</div>
                  <div className="mt-2 h-3 w-full overflow-hidden rounded-sm border-2 border-black">
                    <div className="h-full bg-yellow" style={{ width: `${Math.min(100, (calc.currentLtv / m.liquidationThreshold) * 100)}%` }} />
                  </div>
                  <div className="mt-1 text-[10px] font-bold text-muted-foreground">Liquidation threshold {m.liquidationThreshold}%</div>
                </div>
                <div className="rounded-md border-[3px] border-black bg-red p-3 text-white">
                  <div className="text-[10px] font-bold uppercase tracking-widest">Liquidation price</div>
                  <div className="font-display text-2xl">{fmtPrice(calc.liqPrice)}</div>
                  <div className="mt-1 text-xs font-bold">{calc.dropPct.toFixed(1)}% below current {fmtPrice(m.price)}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Transaction summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm font-semibold">
              {[
                ["Collateral", `${amount.toLocaleString()} ${m.symbol} (${usd(calc.collateralUsd)})`],
                ["You borrow", `${usd(calc.borrow)} USDC`],
                ["Borrow APR (variable)", `${m.borrowApr.toFixed(1)}%`],
                ["Est. interest / 30 days", usd((calc.borrow * m.borrowApr) / 100 / 12)],
                ["Liquidation bonus", m.tier === "New" ? "15%" : "8%"],
                ["Network fee", "≈ $0.03 on Robinhood Chain"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between border-b-2 border-dashed border-black/30 pb-1.5">
                  <span className="text-muted-foreground">{k}</span>
                  <span>{v}</span>
                </div>
              ))}

              {missingChain ? (
                <Button size="lg" variant="ink" className="mt-3 w-full" onClick={() => wallet.openConnect(missingChain)}>
                  <Wallet strokeWidth={3} /> Connect {CHAINS[missingChain].label} wallet
                </Button>
              ) : wrongChain ? (
                <Button size="lg" variant="destructive" className="mt-3 w-full" onClick={() => wallet.switchNetwork(wrongChain).catch(() => {})}>
                  <AlertTriangle strokeWidth={3} /> Switch wallet to {CHAINS[wrongChain].label}
                </Button>
              ) : null}
              <Dialog open={confirmOpen} onOpenChange={(o) => { setConfirmOpen(o); if (!o) setSignState({}) }}>
                {!missingChain && !wrongChain && (
                <DialogTrigger asChild>
                  <Button size="lg" className="mt-3 w-full" disabled={calc.collateralUsd === 0 || overBalance}>
                    Review deposit & borrow
                  </Button>
                </DialogTrigger>
                )}
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Confirm position</DialogTitle>
                    <DialogDescription>
                      {simulated
                        ? `Test mode: signing settles on the simulated ledger. Your ${m.symbol} is locked, gas is paid in ${required.map((c) => CHAINS[c].nativeCurrency.symbol).filter((v, i, a) => a.indexOf(v) === i).join(" + ")}, and USDC lands in your Robinhood Chain wallet.`
                        : `You sign the position intent with your ${m.chain} wallet. No contracts are deployed yet, so nothing is broadcast. Use test mode to simulate settlement.`}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-2 rounded-md border-[3px] border-black bg-white p-4 text-sm font-semibold">
                    <div className="flex justify-between"><span>Deposit</span><span>{amount.toLocaleString()} {m.symbol}</span></div>
                    <div className="flex justify-between"><span>Borrow</span><span>{usd(calc.borrow)} USDC</span></div>
                    <div className="flex justify-between"><span>Health factor after</span><span>{hf > 90 ? "∞" : hf.toFixed(2)}</span></div>
                    <div className="flex justify-between"><span>Liquidation price</span><span>{fmtPrice(calc.liqPrice)}</span></div>
                  </div>
                  {m.chain !== "Robinhood" && (
                    <ol className="space-y-1.5 text-sm font-semibold">
                      {[`Lock ${m.symbol} on ${m.chain}`, "Bridge to Robinhood Chain vault", "Mint position & send USDC"].map((s, i) => (
                        <li key={s} className="flex items-center gap-2">
                          <span className="flex size-5 items-center justify-center rounded-sm border-2 border-black bg-yellow text-[10px] font-bold">{i + 1}</span>
                          {s}
                        </li>
                      ))}
                    </ol>
                  )}
                  <div className="space-y-1 rounded-md border-[3px] border-black bg-secondary p-3 text-xs font-bold">
                    {required.map((c) => (
                      <div key={c} className="flex justify-between">
                        <span>{c === "robinhood" && collateralChain !== "robinhood" ? "Receive USDC on" : "Sign with"} {CHAINS[c].label}</span>
                        <span className="font-mono">
                          {wallet.connections[c]?.walletName} · {shortAddress(wallet.connections[c]?.address ?? "")}
                          {wallet.connections[c]?.simulated && " (sim)"}
                        </span>
                      </div>
                    ))}
                  </div>
                  {signState.error && <div className="rounded-md border-[3px] border-black bg-red p-2 text-xs font-bold text-white">{signState.error}</div>}
                  {simulated && !signState.settled && (
                    <div className="text-xs font-semibold text-muted-foreground">
                      Est. gas: {required.map((c) => `${GAS_PER_TX[c]} ${CHAINS[c].nativeCurrency.symbol} on ${CHAINS[c].label}`).join(" · ")}
                    </div>
                  )}
                  {signState.signature && !signState.settled && (
                    <div className="rounded-md border-[3px] border-black bg-lime p-2 text-xs font-bold">
                      Signed ✓ <span className="break-all font-mono font-normal">{signState.signature.slice(0, 42)}…</span>
                    </div>
                  )}
                  {signState.settled && (
                    <div className="space-y-1 rounded-md border-[3px] border-black bg-lime p-3 text-xs font-bold">
                      <div className="text-sm">Position {signState.settled.id} opened ✓</div>
                      <div>{usd(Math.floor(calc.borrow * 100) / 100)} USDC sent to {shortAddress(wallet.connections.robinhood?.address ?? "")}</div>
                      <div className="break-all font-mono font-normal">tx {signState.settled.tx.slice(0, 26)}…</div>
                    </div>
                  )}
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setConfirmOpen(false)}>{signState.signature ? "Close" : "Cancel"}</Button>
                    {signState.settled && (
                      <Button variant="lime" asChild>
                        <Link to="/dashboard">View on dashboard</Link>
                      </Button>
                    )}
                    {!signState.signature && (
                      <Button variant="lime" onClick={signAndConfirm} disabled={signState.loading}>
                        {signState.loading ? <Loader2 className="animate-spin" strokeWidth={3} /> : <Check strokeWidth={3} />} Sign & confirm
                      </Button>
                    )}
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        </div>

        {/* Right: asset risk */}
        <div className="flex flex-col gap-5">
          <Card className="bg-yellow">
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3">
                <TokenIcon symbol={m.symbol} color={m.color} size="lg" />
                <div>
                  <div className="font-display text-2xl">{m.symbol}</div>
                  <div className="text-xs font-bold">{m.name}</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <ChainBadge chain={m.chain} className="bg-white" />
                <TierBadge tier={m.tier} />
              </div>
              <div className="font-display text-3xl">{fmtPrice(m.price)}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Risk engine</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm font-semibold">
              <div className="flex items-center justify-between">
                <span>Composite score</span>
                <ScoreBar score={m.riskScore} />
              </div>
              <Separator />
              {[
                ["Liquidity depth", compact(m.liquidityUsd, "$")],
                ["Top-10 holder concentration", `${m.top10HoldersPct}%`],
                ["7-day volatility", `${m.volatility7d}%`],
                ["Max LTV", `${m.ltv}%`],
                ["Liquidation threshold", `${m.liquidationThreshold}%`],
                ["Deposit cap used", `${Math.round((m.totalDepositedUsd / m.depositCapUsd) * 100)}%`],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between">
                  <span className="text-muted-foreground">{k}</span>
                  <span className="tabular-nums">{v}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className={cn(hf < 1.3 ? "bg-orange" : "bg-white")}>
            <CardContent className="flex gap-3 text-sm font-semibold">
              {hf < 1.3 ? <ShieldAlert className="size-6 shrink-0" strokeWidth={2.5} /> : <Info className="size-6 shrink-0" strokeWidth={2.5} />}
              <p>
                {hf < 1.3
                  ? "This borrow is close to liquidation. Lower the borrow amount or add collateral to stay safe during meme volatility."
                  : "Keep your health factor above 1.5. Memecoin prices can move 30%+ within hours, and liquidation bots sweep positions below 1.0 in the same block."}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
