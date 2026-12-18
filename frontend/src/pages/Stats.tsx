import { compact, usd } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { markets } from "@/data/markets"
import { chainBreakdown, protocolStats, tvlHistory } from "@/data/stats"
import { Link } from "react-router-dom"
import { ChainBadge, PageHeader, ScoreBar, StatTile, TokenIcon, themed } from "@/components/shared"
import { OraclePanel } from "@/components/OraclePanel"

function BarChart({ data }: { data: { month: string; tvl: number }[] }) {
  const max = 500
  return (
    <div className="relative h-64 w-full">
      {/* target line */}
      <div className="absolute right-0 left-0 border-t-[3px] border-dashed border-red" style={{ bottom: `${(protocolStats.tvlTargetUsd / 1e6 / max) * 100}%` }}>
        <span className="absolute -top-6 right-0 rounded-sm border-2 border-black bg-red px-1.5 text-[10px] font-bold text-white">$500M target</span>
      </div>
      <div className="flex h-full items-end gap-1 border-b-[3px] border-l-[3px] border-black px-1 sm:gap-3 sm:px-3">
        {data.map((d, i) => (
          <div key={d.month} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
            <span className="text-[8px] font-bold sm:text-[10px]">${d.tvl}M</span>
            <div
              className="w-full border-2 border-b-0 border-black shadow-[2px_0_0_0_var(--shadow)] sm:border-[3px] sm:shadow-[3px_0_0_0_var(--shadow)]"
              style={{ height: `${(d.tvl / max) * 100}%`, backgroundColor: i === data.length - 1 ? "#F97316" : "var(--yellow)" }}
            />
            <span className="-mb-6 text-[9px] font-bold uppercase sm:text-[11px]">{d.month}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function Stats() {
  const s = protocolStats
  const tvlPct = (s.tvlUsd / s.tvlTargetUsd) * 100
  const borrowersPct = (s.borrowers / s.borrowersTarget) * 100
  const top = [...markets].filter((m) => m.ltv > 0).sort((a, b) => b.totalDepositedUsd - a.totalDepositedUsd).slice(0, 8)

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader
        title="Protocol Stats"
        subtitle="MemeLend on Robinhood Chain · multi-asset memecoin lending with cross-chain collateral from Solana and Base."
        actions={<Badge variant="lime">All systems operational</Badge>}
      />

      <div className="grid grid-cols-1 gap-5 px-4 sm:px-6 pt-5 lg:grid-cols-2">
        <div className="rounded-md border-[3px] border-black bg-yellow p-5 shadow-[6px_6px_0_0_var(--shadow)]">
          <div className="text-xs font-bold uppercase tracking-widest">Total value locked</div>
          <div className="mt-1 flex items-end gap-3">
            <span className="font-display text-4xl sm:text-5xl">{compact(s.tvlUsd, "$")}</span>
            <span className="mb-1 font-bold">/ {compact(s.tvlTargetUsd, "$")} target</span>
          </div>
          <div className="mt-4 h-6 w-full overflow-hidden rounded-sm border-[3px] border-black bg-white">
            <div className="h-full border-r-[3px] border-black bg-black" style={{ width: `${tvlPct}%` }} />
          </div>
          <div className="mt-2 flex justify-between text-xs font-bold uppercase"><span>{tvlPct.toFixed(1)}% of target</span><span>{compact(s.tvlTargetUsd - s.tvlUsd, "$")} to go</span></div>
        </div>
        <div className="rounded-md border-[3px] border-black bg-lime p-5 shadow-[6px_6px_0_0_var(--shadow)]">
          <div className="text-xs font-bold uppercase tracking-widest">Borrowers</div>
          <div className="mt-1 flex items-end gap-3">
            <span className="font-display text-4xl sm:text-5xl">{s.borrowers.toLocaleString()}</span>
            <span className="mb-1 font-bold">/ {s.borrowersTarget.toLocaleString()} target</span>
          </div>
          <div className="mt-4 h-6 w-full overflow-hidden rounded-sm border-[3px] border-black bg-white">
            <div className="h-full border-r-[3px] border-black bg-black" style={{ width: `${borrowersPct}%` }} />
          </div>
          <div className="mt-2 flex justify-between text-xs font-bold uppercase"><span>{borrowersPct.toFixed(1)}% of target</span><span>{(s.borrowersTarget - s.borrowers).toLocaleString()} to go</span></div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 px-4 sm:px-6 pt-5 xl:grid-cols-5">
        <StatTile label="Total borrowed" value={compact(s.totalBorrowedUsd, "$")} hint="USDC outstanding" />
        <StatTile label="Lenders" value={s.lenders.toLocaleString()} />
        <StatTile label="Markets" value={s.markets} hint={`${s.chains} chains`} />
        <StatTile label="Liquidations 24h" value={s.liquidations24h.toLocaleString()} tone="orange" hint={compact(s.liquidatedVolume24h, "$") + " volume"} />
        <StatTile label="Bad debt" value={usd(s.badDebtUsd, 0)} hint="0.006% of TVL" />
      </div>

      <div className="grid grid-cols-1 gap-5 px-4 sm:px-6 py-5 xl:grid-cols-[1.4fr_1fr_300px]">
        <Card>
          <CardHeader className="flex-row flex-wrap gap-2 items-center justify-between">
            <CardTitle className="text-base">TVL growth (2026)</CardTitle>
            <Badge>Monthly</Badge>
          </CardHeader>
          <CardContent className="pb-8">
            <BarChart data={tvlHistory} />
          </CardContent>
        </Card>

        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader><CardTitle className="text-base">Collateral by chain</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex h-8 w-full overflow-hidden rounded-sm border-[3px] border-black">
                {chainBreakdown.map((c) => (
                  <div key={c.chain} className="flex h-full items-center justify-center border-r-[3px] border-black text-[11px] font-bold last:border-r-0" style={{ width: `${c.share}%`, backgroundColor: themed(c.color) }}>
                    {c.share.toFixed(0)}%
                  </div>
                ))}
              </div>
              {chainBreakdown.map((c) => (
                <div key={c.chain} className="flex items-center justify-between text-sm font-semibold">
                  <span className="flex items-center gap-2"><span className="size-3.5 border-2 border-black" style={{ backgroundColor: themed(c.color) }} />{c.chain === "Robinhood" ? "Robinhood Chain" : c.chain}</span>
                  <span className="tabular-nums">{compact(c.collateralUsd, "$")}</span>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card className="bg-paper">
            <CardHeader><CardTitle className="text-base">Risk parameters</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm font-semibold">
              {[
                ["Oracle update interval", "2 seconds"],
                ["Min. collateral liquidity", "$1,000,000"],
                ["Max LTV (blue-chip memes)", "25%"],
                ["Max LTV (new coins)", "10%"],
                ["Liquidation trigger", "Health < 1.00"],
                ["Oracle updates / day", s.oracleUpdatesPerDay.toLocaleString()],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between border-b-2 border-dashed border-black/30 pb-1"><span className="text-muted-foreground">{k}</span><span>{v}</span></div>
              ))}
            </CardContent>
          </Card>
        </div>

        <OraclePanel limit={8} className="self-start" />
      </div>

      <div className="px-4 sm:px-6 pb-6">
        <Card className="gap-3 py-4">
          <CardHeader><CardTitle className="text-base">Top markets by deposits</CardTitle></CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-black"><TableHead>#</TableHead><TableHead>Asset</TableHead><TableHead>Deposited</TableHead><TableHead>Borrowed</TableHead><TableHead>Utilization</TableHead><TableHead>Risk score</TableHead><TableHead>Max LTV</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {top.map((m, i) => (
                  <TableRow key={m.symbol}>
                    <TableCell className="font-display">{i + 1}</TableCell>
                    <TableCell>
                      <Link to={`/markets/${m.symbol}`} className="flex items-center gap-2 hover:underline"><TokenIcon symbol={m.symbol} color={m.color} size="sm" /><span className="font-bold">{m.symbol}</span><ChainBadge chain={m.chain} /></Link>
                    </TableCell>
                    <TableCell>{compact(m.totalDepositedUsd, "$")}</TableCell>
                    <TableCell>{compact(m.totalBorrowedUsd, "$")}</TableCell>
                    <TableCell className="w-48">
                      <div className="flex items-center gap-2">
                        <Progress value={(m.totalBorrowedUsd / m.totalDepositedUsd) * 100} className="h-2" indicatorClassName="bg-orange" />
                        <span className="text-xs font-bold">{((m.totalBorrowedUsd / m.totalDepositedUsd) * 100).toFixed(0)}%</span>
                      </div>
                    </TableCell>
                    <TableCell><ScoreBar score={m.riskScore} /></TableCell>
                    <TableCell><Badge>{m.ltv}%</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
