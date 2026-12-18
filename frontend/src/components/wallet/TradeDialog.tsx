import { useState } from "react"
import { Link } from "react-router-dom"
import { ArrowDownUp, Check, Fuel, Wallet } from "lucide-react"

import { cn, price as fmtPrice, usd } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ChainBadge, TokenIcon, themed } from "@/components/shared"
import { markets } from "@/data/markets"
import { CHAINS, chainFromApp } from "@/lib/wallet/chains"
import { shortAddress } from "@/lib/wallet/encoding"
import { GAS_PER_TX, LedgerError, SWAP_FEE, USDC, getAccount, payPrice, quoteSwap, swap, useLedger, type PayAsset } from "@/lib/wallet/ledger"
import { useWallet } from "@/lib/wallet/WalletContext"

const num = (n: number, max = 6) => n.toLocaleString(undefined, { maximumFractionDigits: max })

/** Buy or sell a memecoin with a simulated wallet (test mode). */
export function TradeDialog({ symbol, onClose }: { symbol: string | null; onClose(): void }) {
  return (
    <Dialog open={!!symbol} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">{symbol && <TradeBody key={symbol} symbol={symbol} onClose={onClose} />}</DialogContent>
    </Dialog>
  )
}

function TradeBody({ symbol, onClose }: { symbol: string; onClose(): void }) {
  const w = useWallet()
  useLedger() // re-render on balance changes
  const m = markets.find((x) => x.symbol === symbol)!
  const chain = chainFromApp(m.chain).id
  const cfg = CHAINS[chain]
  const native = cfg.nativeCurrency.symbol
  const conn = w.connections[chain]

  const [side, setSide] = useState<"buy" | "sell">("buy")
  const [pay, setPay] = useState<PayAsset>("USDC")
  const [amount, setAmount] = useState("")
  const [state, setState] = useState<{ error?: string; done?: { tx: string; out: number } }>({})

  const header = (
    <DialogHeader>
      <DialogTitle className="flex items-center gap-2">
        <TokenIcon symbol={m.symbol} color={m.color} size="sm" /> Trade {m.symbol}
      </DialogTitle>
      <DialogDescription className="flex items-center gap-2">
        {m.name} · {fmtPrice(m.price)} <ChainBadge chain={m.chain} />
      </DialogDescription>
    </DialogHeader>
  )

  if (!conn || !conn.simulated)
    return (
      <>
        {header}
        <div className="rounded-md border-[3px] border-black bg-secondary p-3 text-sm font-semibold">
          {!conn
            ? `Connect a ${cfg.label} wallet to buy ${m.symbol}.`
            : `Trading is simulated: turn on test mode and connect a simulated ${cfg.label} wallet to buy ${m.symbol}. Real swaps aren't wired up yet.`}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button
            variant="ink"
            onClick={() => {
              if (conn && !w.testMode) w.setTestMode(true)
              onClose()
              w.openConnect(chain)
            }}
          >
            <Wallet strokeWidth={3} /> {conn ? "Use a simulated wallet" : `Connect ${cfg.label} wallet`}
          </Button>
        </DialogFooter>
      </>
    )

  const acct = getAccount(chain, conn.address)
  const payLabel = pay === "native" ? native : USDC
  const payBal = pay === "native" ? (acct?.native ?? 0) : (acct?.tokens[USDC] ?? 0)
  const tokenBal = acct?.tokens[m.symbol] ?? 0
  const inBal = side === "buy" ? payBal : tokenBal
  const inSym = side === "buy" ? payLabel : m.symbol
  const outSym = side === "buy" ? m.symbol : payLabel
  const a = Number(amount) || 0
  const out = quoteSwap(chain, m.symbol, side, pay, a)
  // When spending the gas token itself, leave enough for the transaction fee.
  const maxIn = side === "buy" && pay === "native" ? Math.max(0, payBal - GAS_PER_TX[chain]) : inBal
  const over = a > maxIn + 1e-12
  const feeUsd = (side === "buy" ? a * payPrice(chain, pay) : a * m.price) * SWAP_FEE

  const confirm = () => {
    try {
      const res = swap({ chain, address: conn.address, symbol: m.symbol, side, pay, amountIn: a })
      setState({ done: res })
    } catch (e) {
      setState({ error: e instanceof LedgerError ? e.message : (e as Error).message })
    }
  }

  return (
    <>
      {header}

      <div className="grid grid-cols-2 gap-2">
        {(["buy", "sell"] as const).map((s) => (
          <button
            key={s}
            type="button"
            disabled={!!state.done}
            onClick={() => { setSide(s); setAmount(""); setState({}) }}
            className={cn("rounded-md border-[3px] border-black py-2 text-sm font-bold uppercase", side === s ? (s === "buy" ? "bg-lime" : "bg-orange") : "bg-white hover:bg-secondary")}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between text-xs font-bold">
        <span className="uppercase text-muted-foreground">{side === "buy" ? "Pay with" : "Receive"}</span>
        <div className="flex gap-1.5">
          {(["USDC", "native"] as const).map((p) => (
            <button
              key={p}
              type="button"
              disabled={!!state.done}
              onClick={() => { setPay(p); setAmount(""); setState({}) }}
              className={cn("rounded-sm border-2 border-black px-2 py-0.5", pay === p ? "bg-yellow" : "bg-white hover:bg-yellow")}
            >
              {p === "native" ? native : USDC}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5 rounded-md border-[3px] border-black bg-secondary p-3">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="uppercase">{side === "buy" ? "You pay" : "You sell"}</span>
          <button type="button" className="underline underline-offset-2" onClick={() => setAmount(String(+maxIn.toFixed(9)))} disabled={!!state.done}>
            Balance {num(inBal)} {inSym} · Max
          </button>
        </div>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            min={0}
            step="any"
            placeholder="0.00"
            value={amount}
            onChange={(e) => { setAmount(e.target.value); setState({}) }}
            disabled={!!state.done}
            className="h-12 font-display text-xl"
            aria-label={`Amount of ${inSym}`}
          />
          <span className="w-20 text-right text-sm font-bold">{inSym}</span>
        </div>
        <div className="flex gap-1.5">
          {[25, 50, 100].map((p) => (
            <Button key={p} size="sm" variant="outline" disabled={!!state.done} onClick={() => setAmount(String(+((maxIn * p) / 100).toFixed(9)))}>
              {p === 100 ? "Max" : `${p}%`}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex justify-center"><ArrowDownUp className="size-5" strokeWidth={3} /></div>

      <div className="flex items-center justify-between rounded-md border-[3px] border-black bg-white p-3">
        <div>
          <div className="text-xs font-bold uppercase text-muted-foreground">You receive (est.)</div>
          <div className="font-display text-2xl tabular-nums">{num(out, outSym === m.symbol ? 2 : 6)}</div>
        </div>
        <div className="flex items-center gap-2 text-sm font-bold">
          {outSym === m.symbol && <span className="size-3 border-2 border-black" style={{ backgroundColor: themed(m.color) }} />}
          {outSym}
        </div>
      </div>

      <div className="space-y-0.5 text-xs font-semibold text-muted-foreground">
        <div className="flex justify-between"><span>Swap fee</span><span>{SWAP_FEE * 100}% · {usd(feeUsd)}</span></div>
        <div className="flex justify-between"><span className="flex items-center gap-1"><Fuel className="size-3" strokeWidth={3} /> Gas</span><span>{GAS_PER_TX[chain]} {native} (you have {num(acct?.native ?? 0)})</span></div>
        <div className="flex justify-between"><span>Wallet</span><span>{conn.walletName} · {shortAddress(conn.address)}</span></div>
      </div>

      {over && !state.done && <div className="rounded-md border-[3px] border-black bg-red p-2 text-xs font-bold text-white">Not enough {inSym}{side === "buy" && pay === "native" ? " (some is kept for gas)" : ""}.</div>}
      {state.error && <div className="rounded-md border-[3px] border-black bg-red p-2 text-xs font-bold text-white">{state.error}</div>}
      {state.done && (
        <div className="rounded-md border-[3px] border-black bg-lime p-2 text-xs font-bold">
          {side === "buy" ? "Bought" : "Sold"} ✓ received {num(state.done.out)} {outSym} · <span className="font-mono font-normal">tx {shortAddress(state.done.tx, 8)}</span>
        </div>
      )}

      <DialogFooter>
        {state.done ? (
          <>
            <Button variant="outline" onClick={() => { setAmount(""); setState({}) }}>Trade again</Button>
            {side === "buy" && m.ltv > 0 ? (
              <Button variant="lime" asChild onClick={onClose}>
                <Link to={`/borrow?asset=${m.symbol}`}>Use as collateral</Link>
              </Button>
            ) : (
              <Button variant="lime" onClick={onClose}>Done</Button>
            )}
          </>
        ) : (
          <>
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button variant={side === "buy" ? "lime" : "orange"} disabled={!(a > 0) || over} onClick={confirm}>
              <Check strokeWidth={3} /> {side === "buy" ? `Buy ${m.symbol}` : `Sell ${m.symbol}`}
            </Button>
          </>
        )}
      </DialogFooter>
    </>
  )
}
