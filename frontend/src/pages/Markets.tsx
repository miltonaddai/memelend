import { useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { ArrowDownUp, Info, Search, ShieldCheck } from "lucide-react"

import { compact, price as fmtPrice, cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { markets, type Chain, type Market } from "@/data/markets"
import { protocolStats } from "@/data/stats"
import { ChainBadge, PageHeader, ScoreBar, StatTile, TierBadge, TokenIcon } from "@/components/shared"
import { TradeDialog } from "@/components/wallet/TradeDialog"
import { OraclePanel } from "@/components/OraclePanel"

type SortKey = "totalDepositedUsd" | "riskScore" | "ltv" | "liquidityUsd"
type ChainFilter = "All" | Chain

export default function Markets() {
  const [chain, setChain] = useState<ChainFilter>("All")
  const navigate = useNavigate()
  /** Rows and cards open the token page, unless the click was on a button or link inside them. */
  const openFromRow = (e: React.MouseEvent, symbol: string) => {
    if ((e.target as HTMLElement).closest("button, a, [role=dialog]")) return
    navigate(`/markets/${symbol}`)
  }
  const [trade, setTrade] = useState<string | null>(null)
  const [q, setQ] = useState("")
  const [sort, setSort] = useState<SortKey>("totalDepositedUsd")

  const rows = useMemo(() => {
    return markets
      .filter((m) => chain === "All" || m.chain === chain)
      .filter((m) => (m.symbol + m.name).toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => b[sort] - a[sort])
  }, [chain, q, sort])

  const totalDeposits = markets.reduce((s, m) => s + m.totalDepositedUsd, 0)

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader
        title="Markets"
        subtitle="Deposit memecoins from Robinhood Chain, Solana and Base as collateral and borrow USDC. Every market is scored by the risk engine."
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/earn">Supply USDC</Link>
            </Button>
            <Button asChild>
              <Link to="/borrow">Borrow USDC</Link>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 px-4 sm:px-6 pt-5 xl:grid-cols-4">
        <StatTile label="Total deposits" value={compact(totalDeposits, "$")} tone="yellow" hint={`${markets.filter((m) => m.ltv > 0).length} eligible markets`} />
        <StatTile label="Total borrowed" value={compact(protocolStats.totalBorrowedUsd, "$")} hint="USDC outstanding" />
        <StatTile label="Protocol TVL" value={compact(protocolStats.tvlUsd, "$")} tone="lime" hint={`${Math.round((protocolStats.tvlUsd / protocolStats.tvlTargetUsd) * 100)}% of $500M target`} />
        <StatTile label="Borrowers" value={protocolStats.borrowers.toLocaleString()} hint="of 1,000,000 target" />
      </div>

      <div className="grid flex-1 grid-cols-1 gap-5 px-4 sm:px-6 py-5 2xl:grid-cols-[1fr_280px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <Tabs value={chain} onValueChange={(v) => setChain(v as ChainFilter)} className="max-w-full">
              <TabsList>
                {(["All", "Robinhood", "Solana", "Base"] as ChainFilter[]).map((c) => (
                  <TabsTrigger key={c} value={c}>
                    {c === "Robinhood" ? "Robinhood Chain" : c}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            <div className="relative w-full sm:w-auto">
              <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2" strokeWidth={3} />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter tokens" className="h-10 w-full pl-9 sm:w-56" />
            </div>
            <div className="flex w-full flex-wrap items-center gap-2 sm:ml-auto sm:w-auto">
              <span className="flex items-center gap-1 text-xs font-bold uppercase">
                <ArrowDownUp className="size-3.5" strokeWidth={3} /> Sort
              </span>
              {(
                [
                  ["totalDepositedUsd", "Deposits"],
                  ["riskScore", "Risk score"],
                  ["ltv", "LTV"],
                  ["liquidityUsd", "Liquidity"],
                ] as [SortKey, string][]
              ).map(([k, label]) => (
                <Button key={k} size="sm" variant={sort === k ? "ink" : "outline"} onClick={() => setSort(k)}>
                  {label}
                </Button>
              ))}
            </div>
          </div>

          {/* Markets: cards on phones */}
          <div className="grid gap-3 sm:grid-cols-2 xl:hidden">
            {rows.map((m) => (
              <MarketCard key={m.symbol} m={m} onBuy={() => setTrade(m.symbol)} onOpen={(e) => openFromRow(e, m.symbol)} />
            ))}
          </div>

          {/* Markets table */}
          <div className="hidden overflow-hidden rounded-md xl:block border-[3px] border-black bg-white shadow-[4px_4px_0_0_var(--shadow)]">
            <Table className="text-[13px] [&_td]:px-2 [&_th]:px-2">
              <TableHeader>
                <TableRow className="hover:bg-black">
                  <TableHead>Asset</TableHead>
                  <TableHead>Price / 24h</TableHead>
                  <TableHead>Liquidity depth</TableHead>
                  <TableHead>Top-10 holders</TableHead>
                  <TableHead>7d volatility</TableHead>
                  <TableHead>Risk score</TableHead>
                  <TableHead>Max LTV</TableHead>
                  <TableHead>Deposited</TableHead>
                  <TableHead>Borrow APR</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((m) => {
                  const ineligible = m.ltv === 0
                  return (
                    <TableRow key={m.symbol} onClick={(e) => openFromRow(e, m.symbol)} className={cn("cursor-pointer", ineligible && "bg-secondary/70 text-muted-foreground")}>
                      <TableCell>
                        <Link to={`/markets/${m.symbol}`} className="group flex items-center gap-2" aria-label={`${m.symbol} details`}>
                          <TokenIcon symbol={m.symbol} color={m.color} />
                          <div>
                            <div className="flex items-center gap-2 font-bold text-black">
                              {m.symbol}
                              <ChainBadge chain={m.chain} />
                            </div>
                            <div className="text-xs text-muted-foreground group-hover:underline">{m.name}</div>
                          </div>
                        </Link>
                      </TableCell>
                      <TableCell className="tabular-nums">
                        <div>{fmtPrice(m.price)}</div>
                        <div className={cn("text-xs font-bold", m.change24h >= 0 ? "text-lime" : "text-red")}
                          style={m.change24h >= 0 ? { WebkitTextStroke: "0.4px #000" } : undefined}>
                          {m.change24h >= 0 ? "+" : ""}
                          {m.change24h.toFixed(1)}%
                        </div>
                      </TableCell>
                      <TableCell className={cn("tabular-nums", m.liquidityUsd < 1_000_000 && "font-bold text-red")}>
                        {compact(m.liquidityUsd, "$")}
                      </TableCell>
                      <TableCell className="tabular-nums">{m.top10HoldersPct.toFixed(1)}%</TableCell>
                      <TableCell className="tabular-nums">{m.volatility7d}%</TableCell>
                      <TableCell>
                        <ScoreBar score={m.riskScore} />
                      </TableCell>
                      <TableCell>
                        {ineligible ? (
                          <Badge variant="destructive">Not eligible</Badge>
                        ) : (
                          <div className="flex flex-col items-start gap-1">
                            <span className="inline-flex min-w-12 justify-center rounded-sm border-2 border-black bg-yellow px-1.5 py-0.5 font-display text-sm">
                              {m.ltv}%
                            </span>
                            <TierBadge tier={m.tier} />
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="w-24">
                          <div className="tabular-nums">{compact(m.totalDepositedUsd, "$")}</div>
                          {m.depositCapUsd > 0 && (
                            <Progress
                              value={(m.totalDepositedUsd / m.depositCapUsd) * 100}
                              className="mt-1 h-2"
                              indicatorClassName={(m.totalDepositedUsd / m.depositCapUsd) > 0.85 ? "bg-orange" : "bg-lime"}
                            />
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="tabular-nums">{m.borrowApr ? `${m.borrowApr.toFixed(1)}%` : "—"}</TableCell>
                      <TableCell className="text-right">
                        <MarketActions m={m} onBuy={() => setTrade(m.symbol)} />
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          {/* Risk engine explainer */}
          <Card className="bg-paper">
            <CardHeader className="flex-row items-center gap-2">
              <ShieldCheck className="size-5" strokeWidth={2.5} />
              <CardTitle className="text-base">How the risk engine sets LTV</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-4">
              {[
                { t: "Blue-chip memes", d: "BONK, WIF, PEPE · score ≥ 75", ltv: "25%", c: "bg-lime" },
                { t: "Established", d: "Deep liquidity · score 45–74", ltv: "15–20%", c: "bg-yellow" },
                { t: "New coins", d: "Score 30–44 · high 7d volatility", ltv: "10%", c: "bg-orange" },
                { t: "Thin markets", d: "Liquidity under $1,000,000", ltv: "Not eligible", c: "bg-red text-white" },
              ].map((x) => (
                <div key={x.t} className="rounded-md border-[3px] border-black bg-white p-3">
                  <div className={cn("mb-2 inline-flex rounded-sm border-2 border-black px-2 py-0.5 font-display text-sm", x.c)}>{x.ltv}</div>
                  <div className="text-sm font-bold uppercase">{x.t}</div>
                  <div className="text-xs text-muted-foreground">{x.d}</div>
                </div>
              ))}
              <p className="flex items-start gap-2 text-xs text-muted-foreground md:col-span-4">
                <Info className="mt-0.5 size-3.5 shrink-0" strokeWidth={3} />
                Score = weighted mix of liquidity depth (45%), holder concentration (25%) and 7-day volatility (30%). Parameters are re-evaluated hourly.
              </p>
            </CardContent>
          </Card>
        </div>

        <OraclePanel limit={10} className="self-start 2xl:sticky 2xl:top-0" />
      </div>
      <TradeDialog symbol={trade} onClose={() => setTrade(null)} />
    </div>
  )
}

function MarketActions({ m, onBuy, className }: { m: Market; onBuy: () => void; className?: string }) {
  const ineligible = m.ltv === 0
  return (
    <div className={cn("flex items-center justify-end gap-1.5", className)}>
      <Button size="sm" variant="lime" className="px-2" onClick={onBuy}>
        Buy
      </Button>
      {ineligible ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <span>
              <Button size="sm" variant="outline" disabled className="px-2">
                Locked
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>Liquidity under $1M: not accepted as collateral</TooltipContent>
        </Tooltip>
      ) : (
        <Button size="sm" asChild className="px-2">
          <Link to={`/borrow?asset=${m.symbol}`}>Deposit</Link>
        </Button>
      )}
    </div>
  )
}

function MarketCard({ m, onBuy, onOpen }: { m: Market; onBuy: () => void; onOpen: (e: React.MouseEvent) => void }) {
  const ineligible = m.ltv === 0
  const stats: [string, string, boolean?][] = [
    ["Liquidity", compact(m.liquidityUsd, "$"), m.liquidityUsd < 1_000_000],
    ["Top-10", `${m.top10HoldersPct.toFixed(1)}%`],
    ["7d vol", `${m.volatility7d}%`],
    ["Deposited", compact(m.totalDepositedUsd, "$")],
    ["Borrow APR", m.borrowApr ? `${m.borrowApr.toFixed(1)}%` : "—"],
    ["Max LTV", ineligible ? "—" : `${m.ltv}%`],
  ]
  return (
    <div onClick={onOpen} className={cn("cursor-pointer rounded-md border-[3px] border-black bg-white p-3 shadow-[4px_4px_0_0_var(--shadow)] transition-transform hover:-translate-y-px", ineligible && "bg-secondary")}>
      <div className="flex items-start justify-between gap-2">
        <Link to={`/markets/${m.symbol}`} className="flex min-w-0 items-center gap-2" aria-label={`${m.symbol} details`}>
          <TokenIcon symbol={m.symbol} color={m.color} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 font-bold">
              {m.symbol}
              <ChainBadge chain={m.chain} />
            </div>
            <div className="truncate text-xs text-muted-foreground">{m.name}</div>
          </div>
        </Link>
        <div className="text-right tabular-nums">
          <div className="text-sm font-bold">{fmtPrice(m.price)}</div>
          <div
            className={cn("text-xs font-bold", m.change24h >= 0 ? "text-lime" : "text-red")}
            style={m.change24h >= 0 ? { WebkitTextStroke: "0.4px #000" } : undefined}
          >
            {m.change24h >= 0 ? "+" : ""}
            {m.change24h.toFixed(1)}%
          </div>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1.5 text-xs">
        {stats.map(([k, v, bad]) => (
          <div key={k} className="rounded-sm border-2 border-black bg-secondary px-1.5 py-1">
            <div className="text-[9px] font-bold uppercase text-muted-foreground">{k}</div>
            <div className={cn("font-bold tabular-nums", bad && "text-red")}>{v}</div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ScoreBar score={m.riskScore} />
          {ineligible ? <Badge variant="destructive">Not eligible</Badge> : <TierBadge tier={m.tier} />}
        </div>
        <MarketActions m={m} onBuy={onBuy} />
      </div>
    </div>
  )
}
