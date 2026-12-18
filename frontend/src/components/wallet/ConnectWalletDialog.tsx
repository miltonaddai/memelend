import { useState } from "react"
import { Link } from "react-router-dom"
import { AlertTriangle, Coins, ExternalLink, FlaskConical, Loader2, LogOut, PenLine, RefreshCw } from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { ChainId, TestScenario, WalletAdapter } from "@/lib/wallet/types"
import { CHAINS, CHAIN_ORDER, evmChainName, explorerAddressUrl } from "@/lib/wallet/chains"
import { shortAddress } from "@/lib/wallet/encoding"
import { SCENARIOS } from "@/lib/wallet/simulated"
import { useWallet } from "@/lib/wallet/WalletContext"
import { CopyButton, chainDot, useNativeBalance } from "./WalletBits"
import { FundingForm, fundingUsd } from "./FundingForm"
import { defaultFunding, fund, getAccount, tokenPrice, useLedger, type Funding } from "@/lib/wallet/ledger"
import { usd } from "@/lib/utils"

export function ConnectWalletDialog() {
  const w = useWallet()
  const chain = w.dialog.chain
  const setChain = (c: ChainId) => w.openConnect(c)
  // Starting balances picked before connecting a simulated wallet, per chain.
  const [funding, setFunding] = useState<Record<ChainId, Funding>>(() => ({
    robinhood: defaultFunding("robinhood"),
    solana: defaultFunding("solana"),
    base: defaultFunding("base"),
  }))

  return (
    <Dialog open={w.dialog.open} onOpenChange={w.setDialogOpen}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Connect wallets</DialogTitle>
          <DialogDescription>
            MemeLend settles on Robinhood Chain and accepts collateral from Solana and Base. Connect one wallet per chain.
          </DialogDescription>
        </DialogHeader>

        {w.testMode && <TestModeBanner />}

        <div className="grid grid-cols-3 gap-2">
          {CHAIN_ORDER.map((id) => {
            const c = CHAINS[id]
            const conn = w.connections[id]
            return (
              <button
                key={id}
                type="button"
                onClick={() => setChain(id)}
                className={cn(
                  "rounded-md border-[3px] border-black px-2 py-2 text-left transition-all",
                  chain === id ? "bg-yellow shadow-[3px_3px_0_0_var(--shadow)]" : "bg-white hover:bg-secondary"
                )}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase">
                  <span className={cn("size-2.5 rounded-full border-2 border-black", conn ? chainDot[id] : "bg-white")} />
                  {c.label}
                </div>
                <div className="mt-0.5 truncate text-[10px] font-semibold text-muted-foreground">
                  {conn ? shortAddress(conn.address) : `${c.network} · not connected`}
                </div>
              </button>
            )
          })}
        </div>

        <ChainPanel chain={chain} funding={funding[chain]} setFunding={(f) => setFunding((prev) => ({ ...prev, [chain]: f }))} />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-black pt-4">
          <label className="flex items-center gap-2 text-sm font-bold uppercase">
            <Switch checked={w.testMode} onCheckedChange={w.setTestMode} />
            Test mode
          </label>
          <Button variant="outline" size="sm" asChild>
            <Link to={`/wallet-test?chain=${chain}`} onClick={() => w.setDialogOpen(false)}>
              <FlaskConical strokeWidth={3} /> Open wallet tester
            </Link>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function TestModeBanner({ className }: { className?: string }) {
  const { scenario, setScenario } = useWallet()
  return (
    <div className={cn("flex flex-wrap items-center gap-3 rounded-md border-[3px] border-black bg-orange p-3", className)}>
      <FlaskConical className="size-5 shrink-0" strokeWidth={3} />
      <div className="min-w-0 flex-1 text-xs font-bold">
        <div className="uppercase tracking-widest">Test mode on</div>
        <div className="font-semibold">Simulated wallets need no extension and never touch real funds.</div>
      </div>
      <Select value={scenario} onValueChange={(v) => setScenario(v as TestScenario)}>
        <SelectTrigger className="h-9 w-48 bg-white text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SCENARIOS.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              {s.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function ChainPanel({ chain, funding, setFunding }: { chain: ChainId; funding: Funding; setFunding(f: Funding): void }) {
  const w = useWallet()
  const conn = w.connections[chain]
  const st = w.status[chain]
  const list = w.walletsFor(chain)
  const sims = list.filter((a) => a.simulated)
  const detected = list.filter((a) => !a.simulated && a.detected)
  const missing = list.filter((a) => !a.detected)
  const [showOthers, setShowOthers] = useState(false)

  return (
    <div className="space-y-3">
      {conn && <ConnectedCard chain={chain} />}
      {st?.error && (
        <div className="flex items-start gap-2 rounded-md border-[3px] border-black bg-red p-2.5 text-xs font-bold text-white">
          <AlertTriangle className="size-4 shrink-0" strokeWidth={3} />
          {st.error}
        </div>
      )}

      {(!conn || showOthers) && (
        <div className="space-y-3">
          {sims.length > 0 && (
            <>
              <FundingForm chain={chain} value={funding} onChange={setFunding} />
              <WalletGroup title="Simulated (test mode) · connects with the balance above" chain={chain} wallets={sims} funding={funding} />
            </>
          )}
          <WalletGroup
            title={`Detected ${CHAINS[chain].family === "evm" ? "EVM" : "Solana"} wallets`}
            chain={chain}
            wallets={detected}
            empty="No wallet extension found for this chain. Install one below, or turn on test mode."
          />
          {missing.length > 0 && <WalletGroup title="Install" chain={chain} wallets={missing} />}
        </div>
      )}
      {conn && (
        <button type="button" className="text-xs font-bold uppercase underline underline-offset-4" onClick={() => setShowOthers((v) => !v)}>
          {showOthers ? "Hide other wallets" : "Use a different wallet"}
        </button>
      )}
    </div>
  )
}

function WalletGroup({ title, chain, wallets, empty, funding }: { title: string; chain: ChainId; wallets: WalletAdapter[]; empty?: string; funding?: Funding }) {
  const w = useWallet()
  const st = w.status[chain]
  const busy = !!st?.connecting
  return (
    <div>
      <div className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{title}</div>
      {wallets.length === 0 && empty && <div className="rounded-md border-2 border-dashed border-black/40 p-3 text-xs font-semibold">{empty}</div>}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {wallets.map((a) => {
          const connecting = st?.connecting === a.id
          const active = w.connections[chain]?.walletId === a.id
          if (!a.detected)
            return (
              <a
                key={a.id}
                href={a.installUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2.5 rounded-md border-[3px] border-black/40 bg-white px-3 py-2 text-sm font-bold opacity-80 hover:border-black hover:opacity-100"
              >
                <span className="flex-1">{a.name}</span>
                <ExternalLink className="size-4" strokeWidth={3} />
              </a>
            )
          return (
            <button
              key={a.id}
              type="button"
              disabled={busy || active}
              onClick={() => w.connect(chain, a.id, a.simulated ? { funding } : undefined).catch(() => {})}
              className={cn(
                "flex items-center gap-2.5 rounded-md border-[3px] border-black bg-white px-3 py-2 text-left text-sm font-bold shadow-[3px_3px_0_0_var(--shadow)] transition-all hover:-translate-y-px hover:bg-yellow disabled:opacity-60",
                active && "bg-lime"
              )}
            >
              <span className="flex-1 truncate">{a.name}</span>
              {a.simulated && <Badge variant="orange" className="text-[9px]">Sim</Badge>}
              {connecting && <Loader2 className="size-4 animate-spin" strokeWidth={3} />}
              {active && <Badge variant="ink" className="text-[9px]">Active</Badge>}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function ConnectedCard({ chain }: { chain: ChainId }) {
  const w = useWallet()
  const conn = w.connections[chain]!
  const cfg = CHAINS[chain]
  const bal = useNativeBalance(chain)
  const wrong = w.isWrongNetwork(chain)
  const [sig, setSig] = useState<{ value?: string; error?: string; loading?: boolean }>({})

  const sign = async () => {
    setSig({ loading: true })
    try {
      setSig({ value: await w.signMessage(chain, `MemeLend: verify ownership of ${conn.address} on ${cfg.label} at ${new Date().toISOString()}`) })
    } catch (e) {
      setSig({ error: (e as Error).message })
    }
  }

  return (
    <div className="space-y-3 rounded-md border-[3px] border-black bg-white p-3 shadow-[4px_4px_0_0_var(--shadow)]">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-sm font-bold">
            {conn.walletName}
            {conn.simulated && <Badge variant="orange" className="text-[9px]">Simulated</Badge>}
          </div>
          <div className="flex items-center gap-1.5 font-mono text-xs">
            {shortAddress(conn.address, 6)}
            <CopyButton value={conn.address} />
            {!conn.simulated && (
              <a href={explorerAddressUrl(cfg, conn.address)} target="_blank" rel="noreferrer" className="inline-flex size-6 items-center justify-center rounded-sm border-2 border-black bg-white hover:bg-yellow" aria-label="View on explorer">
                <ExternalLink className="size-3.5" strokeWidth={3} />
              </a>
            )}
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => w.disconnect(chain)}>
          <LogOut strokeWidth={3} /> Disconnect
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs font-bold">
        <div className="rounded-sm border-2 border-black bg-secondary px-2 py-1.5">
          <div className="text-[9px] uppercase text-muted-foreground">Balance · {cfg.network}</div>
          <div className="flex items-center gap-1.5">
            {bal.loading ? "Loading…" : bal.error ? <span className="text-red" title={bal.error}>Unavailable</span> : bal.value}
            <button type="button" onClick={bal.refresh} aria-label="Refresh balance">
              <RefreshCw className="size-3" strokeWidth={3} />
            </button>
          </div>
        </div>
        <div className={cn("rounded-sm border-2 border-black px-2 py-1.5", wrong ? "bg-red text-white" : "bg-lime")}>
          <div className="text-[9px] uppercase opacity-80">Network</div>
          {cfg.family === "solana" ? `${cfg.label} ${cfg.network}` : wrong ? `On ${evmChainName(conn.evmChainId)}` : `${cfg.label} ${cfg.network}`}
        </div>
      </div>

      {conn.simulated && <SimHoldings chain={chain} address={conn.address} />}

      {wrong && (
        <Button variant="destructive" className="w-full" disabled={w.status[chain]?.switching} onClick={() => w.switchNetwork(chain).catch(() => {})}>
          {w.status[chain]?.switching ? <Loader2 className="animate-spin" strokeWidth={3} /> : <RefreshCw strokeWidth={3} />}
          Switch to {cfg.label} {cfg.network}
        </Button>
      )}

      <div className="space-y-1.5">
        <Button variant="secondary" size="sm" onClick={sign} disabled={sig.loading}>
          {sig.loading ? <Loader2 className="animate-spin" strokeWidth={3} /> : <PenLine strokeWidth={3} />}
          Sign test message
        </Button>
        {sig.value && <div className="break-all rounded-sm border-2 border-black bg-lime/40 p-1.5 font-mono text-[10px]">{sig.value}</div>}
        {sig.error && <div className="text-xs font-bold text-red">{sig.error}</div>}
      </div>
    </div>
  )
}

/** Token balances of a simulated account, with an editor to top up / reset them. */
function SimHoldings({ chain, address }: { chain: ChainId; address: string }) {
  useLedger() // re-render on ledger changes
  const acct = getAccount(chain, address)
  const [editing, setEditing] = useState<Funding | null>(null)
  const held = Object.entries(acct?.tokens ?? {}).filter(([, v]) => v > 0)
  const native = CHAINS[chain].nativeCurrency.symbol

  if (editing)
    return (
      <div className="space-y-2">
        <FundingForm chain={chain} value={editing} onChange={setEditing} />
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
          <Button
            size="sm"
            variant="lime"
            onClick={() => {
              fund(chain, address, editing)
              setEditing(null)
            }}
          >
            <Coins strokeWidth={3} /> Set balances ({usd(fundingUsd(editing), 0)})
          </Button>
        </div>
      </div>
    )

  return (
    <div className="rounded-sm border-2 border-black bg-secondary p-2">
      <div className="mb-1 flex items-center justify-between text-[9px] font-bold uppercase text-muted-foreground">
        <span>Simulated holdings</span>
        <button
          type="button"
          className="underline underline-offset-2 hover:text-foreground"
          onClick={() => setEditing({ native: acct?.native ?? 0, tokens: { ...(acct?.tokens ?? {}) } })}
        >
          Edit balances
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
        <span className="rounded-sm border-2 border-black bg-white px-1.5">⛽ {+(acct?.native ?? 0).toFixed(6)} {native}</span>
        {held.length === 0 && <span className="text-muted-foreground">No tokens</span>}
        {held.map(([sym, v]) => (
          <span key={sym} className="rounded-sm border-2 border-black bg-white px-1.5 tabular-nums" title={usd(v * tokenPrice(sym))}>
            {v.toLocaleString(undefined, { maximumFractionDigits: 4 })} {sym}
          </span>
        ))}
      </div>
    </div>
  )
}
