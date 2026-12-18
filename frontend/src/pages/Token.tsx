import { useMemo, useState } from "react"
import { Link, Navigate, useParams } from "react-router-dom"
import { ArrowLeft, ChevronDown, HandCoins, Info, ShoppingCart } from "lucide-react"

import { cn, compact, price as fmtPrice, usd } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { markets } from "@/data/markets"
import { positions as demoPositions, type Position } from "@/data/positions"
import { ChainBadge, ScoreBar, TierBadge, TokenIcon, healthTone } from "@/components/shared"
import { PriceChart, type RefLine } from "@/components/PriceChart"
import { TradeDialog } from "@/components/wallet/TradeDialog"
import { RANGES, formatTime, priceHistory, rangeSummary, type Range } from "@/lib/priceHistory"
import { useSimPortfolio } from "@/lib/wallet/useSimPortfolio"
import { CHAINS } from "@/lib/wallet/chains"
import { spriteFor } from "@/lib/pixelArt"

function Change({ pct, className }: { pct: number; className?: string }) {
  const up = pct >= 0
  return (
    <span
      className={cn("font-bold tabular-nums", up ? "text-lime" : "text-red", className)}
      style={up ? { WebkitTextStroke: "0.4px #000" } : undefined}
    >
      {up ? "▲ +" : "▼ "}
      {pct.toFixed(2)}%
    </span>
  )
}

function Row({ k, v, className }: { k: string; v: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-3 border-b-2 border-dashed border-black/20 py-1.5 text-sm last:border-0", className)}>
      <span className="font-semibold text-muted-foreground">{k}</span>
      <span className="text-right font-bold tabular-nums">{v}</span>
    </div>
  )
}

export default function Token() {
  const { symbol = "" } = useParams()
  const m = markets.find((x) => x.symbol.toLowerCase() === symbol.toLowerCase())
  const [range, setRange] = useState<Range>("7D")
  const [trade, setTrade] = useState<string | null>(null)
  const [showTable, setShowTable] = useState(false)
  const pf = useSimPortfolio()

  const candles = useMemo(() => (m ? priceHistory(m, range) : []), [m, range])
  if (!m) return <Navigate to="/markets" replace />

  const summary = rangeSummary(candles)
  const ineligible = m.ltv === 0
  const positions: Position[] = (pf.live ? pf.positions : demoPositions).filter((p) => p.collateralSymbol === m.symbol)
  const refLines: RefLine[] = positions.slice(0, 2).map((p) => ({ label: `${p.id} liq.`, value: p.liquidationPrice }))
  const holding = pf.holdings.find((h) => CHAINS[h.chain].appChain === m.chain)
  const held = holding?.account.tokens[m.symbol] ?? 0
  const sprite = spriteFor(m.symbol)
  const usedCap = m.depositCapUsd ? (m.totalDepositedUsd / m.depositCapUsd) * 100 : 0
  const utilization = m.totalDepositedUsd ? (m.totalBorrowedUsd / m.totalDepositedUsd) * 100 : 0

  return (
    <div className="flex min-h-full flex-col">
      {/* Header */}
      <div className="border-b-[3px] border-black bg-paper px-4 py-4 sm:px-6 sm:py-5">
        <Link to="/markets" className="mb-3 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide hover:underline">
          <ArrowLeft className="size-3.5" strokeWidth={3} /> Markets
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <TokenIcon symbol={m.symbol} color={m.color} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-3xl uppercase leading-none sm:text-4xl">{m.symbol}</h1>
                <ChainBadge chain={m.chain} />
                {ineligible ? <Badge variant="destructive">Not eligible</Badge> : <TierBadge tier={m.tier} />}
              </div>
              <div className="mt-1 text-sm font-semibold text-muted-foreground">
                {m.name} · mascot: {sprite.name}
              </div>
            </div>
          </div>
          <div className="flex w-full flex-wrap items-end justify-between gap-3 sm:w-auto sm:justify-end sm:gap-5">
            <div className="sm:text-right">
              <div className="font-display text-3xl leading-none tabular-nums sm:text-4xl">{fmtPrice(m.price)}</div>
              <div className="mt-1 text-sm">
                <Change pct={m.change24h} /> <span className="font-semibold text-muted-foreground">24h</span>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="lime" onClick={() => setTrade(m.symbol)}>
                <ShoppingCart strokeWidth={3} /> Buy / Sell
              </Button>
              {ineligible ? (
                <Button disabled title="Liquidity under $1M: not accepted as collateral">
                  <HandCoins strokeWidth={3} /> Borrow
                </Button>
              ) : (
                <Button asChild>
                  <Link to={`/borrow?asset=${m.symbol}`}>
                    <HandCoins strokeWidth={3} /> Borrow
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 px-4 py-5 sm:px-6 xl:grid-cols-[1fr_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* Range: one row above the chart, scoping the chart and the stats */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs value={range} onValueChange={(v) => setRange(v as Range)} className="max-w-full">
              <TabsList aria-label="Time range">
                {(Object.keys(RANGES) as Range[]).map((r) => (
                  <TabsTrigger key={r} value={r}>
                    {r}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
              {[
                ["Change", <Change key="c" pct={summary.changePct} />],
                ["High", fmtPrice(summary.high)],
                ["Low", fmtPrice(summary.low)],
                ["Volume", compact(summary.volume, "$")],
              ].map(([k, v]) => (
                <div key={k as string} className="rounded-sm border-2 border-black bg-white px-2 py-1">
                  <div className="text-[9px] font-bold uppercase text-muted-foreground">
                    {k} · {range}
                  </div>
                  <div className="text-sm font-bold tabular-nums">{v}</div>
                </div>
              ))}
            </div>
          </div>

          <Card className="gap-3">
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-base">
                {m.symbol} price · USD · last {RANGES[range].label}
              </CardTitle>
              <Badge variant="outline" className="gap-1">
                <Info className="size-3" strokeWidth={3} /> Simulated history
              </Badge>
            </CardHeader>
            <CardContent className="px-3 sm:px-6">
              <PriceChart candles={candles} range={range} refLines={refLines} />
              <p className="mt-2 text-xs font-semibold text-muted-foreground">
                Simulated from this market's 7-day volatility and 24h change. It's not live market data.
                {refLines.length > 0 && " The dashed line marks your position's liquidation price."}
              </p>
              <button
                type="button"
                onClick={() => setShowTable((s) => !s)}
                aria-expanded={showTable}
                className="mt-3 inline-flex items-center gap-1 text-xs font-bold uppercase underline underline-offset-2"
              >
                <ChevronDown className={cn("size-3.5 transition-transform", showTable && "rotate-180")} strokeWidth={3} />
                {showTable ? "Hide" : "Show"} data table
              </button>
              {showTable && (
                <div className="mt-2 max-h-72 overflow-y-auto rounded-md border-[3px] border-black">
                  <Table className="text-xs">
                    <TableHeader>
                      <TableRow className="hover:bg-black">
                        <TableHead>Time</TableHead>
                        <TableHead className="text-right">Price</TableHead>
                        <TableHead className="text-right">Volume</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {[...candles].reverse().map((c) => (
                        <TableRow key={c.t}>
                          <TableCell>{formatTime(c.t, range, true)}</TableCell>
                          <TableCell className="text-right tabular-nums">{fmtPrice(c.price)}</TableCell>
                          <TableCell className="text-right tabular-nums">{compact(c.volume, "$")}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {positions.length > 0 && (
            <Card className="gap-3">
              <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base">Your {m.symbol} positions</CardTitle>
                {!pf.live && <Badge variant="outline">Demo</Badge>}
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                {positions.map((p) => {
                  const tone = healthTone(p.healthFactor)
                  return (
                    <div key={p.id} className="rounded-md border-[3px] border-black bg-secondary p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold">{p.id}</span>
                        <Badge variant={tone.variant}>
                          HF {p.healthFactor.toFixed(2)} · {tone.label}
                        </Badge>
                      </div>
                      <Row k="Collateral" v={`${compact(p.collateralAmount)} ${m.symbol}`} />
                      <Row k="Debt" v={usd(p.borrowedUsdc, 0)} />
                      <Row k="Liquidation price" v={fmtPrice(p.liquidationPrice)} />
                      <Row k="Drop to liquidation" v={`${Math.max(0, (1 - p.liquidationPrice / m.price) * 100).toFixed(1)}%`} />
                    </div>
                  )
                })}
                <Button variant="outline" size="sm" asChild className="sm:col-span-2 sm:justify-self-start">
                  <Link to="/dashboard">Manage on Dashboard</Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Side panels */}
        <div className="flex flex-col gap-5">
          {holding && (
            <Card className="gap-2 bg-lime">
              <CardHeader>
                <CardTitle className="text-base">In your wallet</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="font-display text-2xl tabular-nums">
                  {held.toLocaleString(undefined, { maximumFractionDigits: 4 })} {m.symbol}
                </div>
                <div className="text-sm font-bold">
                  ≈ {usd(held * m.price)} · {holding.walletName} on {CHAINS[holding.chain].label}
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="gap-2">
            <CardHeader>
              <CardTitle className="text-base">Risk profile</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between gap-3 py-1.5">
                <span className="text-sm font-semibold text-muted-foreground">Risk score</span>
                <ScoreBar score={m.riskScore} />
              </div>
              <Row k="Max LTV" v={ineligible ? "Not eligible" : `${m.ltv}%`} />
              <Row k="Liquidation threshold" v={ineligible ? "—" : `${m.liquidationThreshold}%`} />
              <Row k="Liquidation bonus" v={ineligible ? "—" : m.tier === "New" ? "15%" : "8%"} />
              <Row k="Liquidity depth" v={<span className={cn(m.liquidityUsd < 1_000_000 && "text-red")}>{compact(m.liquidityUsd, "$")}</span>} />
              <Row k="Top-10 holders" v={`${m.top10HoldersPct.toFixed(1)}%`} />
              <Row k="7d volatility" v={`${m.volatility7d}%`} />
              {ineligible && (
                <p className="mt-2 rounded-sm border-2 border-black bg-red p-2 text-xs font-bold text-white">
                  Liquidity is under $1M, so {m.symbol} can't be used as collateral yet. You can still trade it.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="gap-2">
            <CardHeader>
              <CardTitle className="text-base">Lending market</CardTitle>
            </CardHeader>
            <CardContent>
              <Row k="Deposited" v={compact(m.totalDepositedUsd, "$")} />
              {m.depositCapUsd > 0 && (
                <div className="py-1.5">
                  <div className="mb-1 flex justify-between text-[10px] font-bold uppercase text-muted-foreground">
                    <span>Deposit cap used</span>
                    <span>
                      {usedCap.toFixed(0)}% of {compact(m.depositCapUsd, "$")}
                    </span>
                  </div>
                  <Progress value={usedCap} className="h-2.5" indicatorClassName={usedCap > 85 ? "bg-orange" : "bg-lime"} />
                </div>
              )}
              <Row k="Borrowed against it" v={compact(m.totalBorrowedUsd, "$")} />
              <Row k="Utilization" v={`${utilization.toFixed(1)}%`} />
              <Row k="Borrow APR" v={m.borrowApr ? `${m.borrowApr.toFixed(1)}%` : "—"} />
              <Row k="Supply APY" v={m.supplyApy ? `${m.supplyApy.toFixed(1)}%` : "—"} />
              <Row k="Oracle price age" v={`${(m.oracleAgeMs / 1000).toFixed(1)}s`} />
            </CardContent>
          </Card>
        </div>
      </div>

      <TradeDialog symbol={trade} onClose={() => setTrade(null)} />
    </div>
  )
}
