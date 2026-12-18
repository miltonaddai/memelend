import { useEffect, useMemo, useRef, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { AlertTriangle, Check, Circle, FlaskConical, Loader2, Minus, Play, Plug, RotateCcw, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { PageHeader } from "@/components/shared"
import { TestModeBanner } from "@/components/wallet/ConnectWalletDialog"
import { WalletIcon, chainDot } from "@/components/wallet/WalletBits"
import type { ChainId, WalletAdapter } from "@/lib/wallet/types"
import { CHAINS, CHAIN_ORDER, evmChainName } from "@/lib/wallet/chains"
import { base58Decode, formatUnits, shortAddress } from "@/lib/wallet/encoding"
import { verifyEd25519 } from "@/lib/wallet/solana"
import { SCENARIOS } from "@/lib/wallet/simulated"
import { useWallet } from "@/lib/wallet/WalletContext"

type StepId = "detect" | "connect" | "network" | "balance" | "sign" | "verify" | "events" | "disconnect"
type StepStatus = "idle" | "running" | "pass" | "warn" | "fail" | "skip"
interface StepState {
  status: StepStatus
  detail?: string
  ms?: number
}

const STEPS: { id: StepId; label: string; hint: string }[] = [
  { id: "detect", label: "Detect provider", hint: "Wallet is injected and announced for this chain family" },
  { id: "connect", label: "Connect & read account", hint: "Request accounts and validate the address format" },
  { id: "network", label: "Network check", hint: "EVM: chain id matches, switch/add network if not" },
  { id: "balance", label: "Read native balance", hint: "Query the chain RPC for the account balance" },
  { id: "sign", label: "Sign message", hint: "Ask the wallet to sign a test message" },
  { id: "verify", label: "Verify signature", hint: "Check the signature against the account" },
  { id: "events", label: "Change events", hint: "Wallet exposes account/network change events" },
  { id: "disconnect", label: "Disconnect", hint: "Revoke the session at the wallet" },
]

const isEvmAddress = (a: string) => /^0x[0-9a-fA-F]{40}$/.test(a)
const isSolAddress = (a: string) => {
  try {
    return base58Decode(a).length === 32
  } catch {
    return false
  }
}

const statusStyle: Record<StepStatus, string> = {
  idle: "bg-white",
  running: "bg-yellow",
  pass: "bg-lime",
  warn: "bg-orange",
  fail: "bg-red text-white",
  skip: "bg-secondary",
}

function StatusIcon({ s }: { s: StepStatus }) {
  const cls = "size-4"
  if (s === "running") return <Loader2 className={cn(cls, "animate-spin")} strokeWidth={3} />
  if (s === "pass") return <Check className={cls} strokeWidth={3} />
  if (s === "fail") return <X className={cls} strokeWidth={3} />
  if (s === "warn") return <AlertTriangle className={cls} strokeWidth={3} />
  if (s === "skip") return <Minus className={cls} strokeWidth={3} />
  return <Circle className={cls} strokeWidth={3} />
}

export default function WalletTest() {
  const w = useWallet()
  const [params, setParams] = useSearchParams()
  const chain = (CHAIN_ORDER.includes(params.get("chain") as ChainId) ? params.get("chain") : "robinhood") as ChainId
  const cfg = CHAINS[chain]
  const wallets = w.walletsFor(chain)
  const walletId = params.get("wallet") ?? ""
  const wallet = wallets.find((a) => a.id === walletId) ?? wallets.find((a) => a.detected)

  const [message, setMessage] = useState("MemeLend wallet test ✓")
  const [stopOnFail, setStopOnFail] = useState(true)
  const [disconnectAfter, setDisconnectAfter] = useState(true)
  const [steps, setSteps] = useState<Record<StepId, StepState>>(() => blankSteps())
  const [running, setRunning] = useState(false)
  const [log, setLog] = useState<string[]>([])
  const [testedAddress, setTestedAddress] = useState<string>()
  const logRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight })
  }, [log])

  // Reset results whenever the target changes.
  useEffect(() => {
    setSteps(blankSteps())
    setTestedAddress(undefined)
  }, [chain, wallet?.id])

  const select = (next: { chain?: ChainId; wallet?: string }) => {
    const p = new URLSearchParams(params)
    if (next.chain) {
      p.set("chain", next.chain)
      p.delete("wallet")
    }
    if (next.wallet) p.set("wallet", next.wallet)
    setParams(p, { replace: true })
  }

  const write = (line: string) => setLog((l) => [...l, `[${new Date().toLocaleTimeString()}] ${line}`])

  async function run(adapter: WalletAdapter) {
    setRunning(true)
    setSteps(blankSteps())
    setTestedAddress(undefined)
    write(`▶ Testing ${adapter.name}${adapter.simulated ? ` (simulated · ${SCENARIOS.find((s) => s.id === w.scenario)?.label})` : ""} on ${cfg.label} ${cfg.network}`)

    let failed = false
    const step = async (id: StepId, fn: () => Promise<{ status?: StepStatus; detail: string } | void>) => {
      if (failed && stopOnFail) {
        setSteps((s) => ({ ...s, [id]: { status: "skip", detail: "Skipped after an earlier failure" } }))
        return
      }
      setSteps((s) => ({ ...s, [id]: { status: "running" } }))
      const t0 = performance.now()
      try {
        const res = (await fn()) ?? { detail: "OK" }
        const status = res.status ?? "pass"
        const ms = Math.round(performance.now() - t0)
        setSteps((s) => ({ ...s, [id]: { status, detail: res.detail, ms } }))
        write(`${status === "pass" ? "✓" : status === "warn" ? "!" : "–"} ${id}: ${res.detail} (${ms}ms)`)
      } catch (e) {
        failed = true
        const ms = Math.round(performance.now() - t0)
        const err = e as { message?: string; code?: number }
        const detail = `${err.message ?? String(e)}${err.code !== undefined ? ` [code ${err.code}]` : ""}`
        setSteps((s) => ({ ...s, [id]: { status: "fail", detail, ms } }))
        write(`✗ ${id}: ${detail} (${ms}ms)`)
      }
    }

    let address = ""
    let sig: Awaited<ReturnType<WalletAdapter["signMessage"]>> | undefined

    await step("detect", async () => {
      if (!adapter.detected) throw new Error(`${adapter.name} was not found. Install it, or use a simulated wallet in test mode.`)
      return { detail: `${adapter.simulated ? "Simulated" : "Injected"} ${adapter.family.toUpperCase()} wallet · id ${adapter.id}` }
    })

    await step("connect", async () => {
      const res = await adapter.connect(cfg)
      address = res.address
      setTestedAddress(address)
      const valid = cfg.family === "evm" ? isEvmAddress(address) : isSolAddress(address)
      if (!valid) return { status: "warn", detail: `Unexpected address format: ${address}` }
      return { detail: `Account ${shortAddress(address, 6)}` }
    })

    await step("network", async () => {
      if (cfg.family === "solana") return { status: "skip", detail: "Solana wallets pick the cluster themselves. The app reads from devnet RPC." }
      const current = await adapter.getChainId!()
      if (current === cfg.chainId) return { detail: `On ${evmChainName(current)} (${current})` }
      write(`  wallet is on ${evmChainName(current)}; requesting switch to ${cfg.chainId}`)
      await adapter.switchChain!(cfg)
      const after = await adapter.getChainId!()
      if (after !== cfg.chainId) throw new Error(`Still on chain ${after} after switch`)
      return { status: "warn", detail: `Was on ${evmChainName(current)}, switched to ${evmChainName(after)}` }
    })

    await step("balance", async () => {
      const bal = await adapter.getBalance(address, cfg)
      return { detail: `${formatUnits(bal, cfg.nativeCurrency.decimals, 6)} ${cfg.nativeCurrency.symbol}${bal === 0n ? " (empty — use a faucet)" : ""}` }
    })

    await step("sign", async () => {
      sig = await adapter.signMessage(address, message)
      return { detail: `Signature ${sig.signature.slice(0, 18)}…${sig.signature.slice(-8)}` }
    })

    await step("verify", async () => {
      if (!sig) throw new Error("No signature to verify")
      if (cfg.family === "solana") {
        if (!sig.publicKey || !sig.signatureBytes) return { status: "warn", detail: "Wallet did not return the bytes needed to verify" }
        const ok = await verifyEd25519(sig.publicKey, message, sig.signatureBytes)
        if (ok === null) return { status: "warn", detail: `Ed25519 not supported by this browser; ${sig.signatureBytes.length}-byte signature unchecked` }
        if (!ok) throw new Error("Ed25519 signature does NOT match the account")
        return { detail: "Ed25519 signature valid for account public key" }
      }
      const bytes = (sig.signature.length - 2) / 2
      if (!/^0x[0-9a-fA-F]+$/.test(sig.signature) || bytes !== 65) throw new Error(`Expected 65-byte signature, got ${bytes} bytes`)
      return {
        status: adapter.simulated ? "warn" : "pass",
        detail: adapter.simulated ? "65-byte format OK (simulated signature, not recoverable)" : "65-byte secp256k1 signature (format check; recover on the backend)",
      }
    })

    await step("events", async () => {
      if (!adapter.onChange) return { status: "warn", detail: "No change events. The app won't notice account switches." }
      const off = adapter.onChange(() => {})
      off()
      return { detail: cfg.family === "evm" ? "accountsChanged / chainChanged / disconnect" : "account change & disconnect" }
    })

    if (disconnectAfter) {
      await step("disconnect", async () => {
        const inUse = CHAIN_ORDER.some((c) => w.connections[c]?.walletId === adapter.id)
        if (inUse) return { status: "skip", detail: "Wallet is in use by the app; leaving the session alone" }
        await adapter.disconnect()
        return { detail: "Session revoked" }
      })
    } else {
      setSteps((s) => ({ ...s, disconnect: { status: "skip", detail: "Kept connected (option off)" } }))
    }

    write(failed ? "■ Finished with failures" : "■ All checks finished")
    setRunning(false)
  }

  const summary = useMemo(() => {
    const vals = Object.values(steps)
    return {
      pass: vals.filter((s) => s.status === "pass").length,
      warn: vals.filter((s) => s.status === "warn").length,
      fail: vals.filter((s) => s.status === "fail").length,
      done: vals.every((s) => s.status !== "idle" && s.status !== "running"),
    }
  }, [steps])

  const groups = [
    { title: "Simulated", items: wallets.filter((a) => a.simulated) },
    { title: "Detected in this browser", items: wallets.filter((a) => !a.simulated && a.detected) },
    { title: "Not installed", items: wallets.filter((a) => !a.detected) },
  ]

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader
        title="Wallet Tester"
        subtitle="Pick a chain and a wallet, then run every step MemeLend relies on: connect, network, balance, signing and events. Test mode adds simulated wallets with scripted failures."
        actions={
          <label className="flex items-center gap-2 rounded-md border-[3px] border-black bg-white px-3 py-2 text-sm font-bold uppercase shadow-[3px_3px_0_0_var(--shadow)]">
            <Switch checked={w.testMode} onCheckedChange={w.setTestMode} />
            Test mode
          </label>
        }
      />

      <div className="grid grid-cols-1 gap-5 px-6 py-5 xl:grid-cols-[380px_1fr]">
        <div className="flex flex-col gap-5">
          {w.testMode ? (
            <TestModeBanner />
          ) : (
            <div className="flex items-center gap-3 rounded-md border-[3px] border-dashed border-black bg-white p-3 text-xs font-semibold">
              <FlaskConical className="size-5 shrink-0" strokeWidth={3} />
              Turn on test mode to try simulated wallets and failure scenarios without an extension.
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">1 · Chain</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-2">
              {CHAIN_ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  disabled={running}
                  onClick={() => select({ chain: id })}
                  className={cn(
                    "rounded-md border-[3px] border-black px-2 py-2 text-left text-xs font-bold uppercase",
                    chain === id ? "bg-yellow shadow-[3px_3px_0_0_var(--shadow)]" : "bg-white hover:bg-secondary"
                  )}
                >
                  <span className={cn("mb-1 block size-2.5 rounded-full border-2 border-black", chainDot[id])} />
                  {CHAINS[id].label}
                  <div className="text-[10px] font-semibold normal-case text-muted-foreground">
                    {CHAINS[id].network}
                    {CHAINS[id].chainId ? ` · ${CHAINS[id].chainId}` : ""}
                  </div>
                </button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">2 · Wallet</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {groups.map(
                (g) =>
                  g.items.length > 0 && (
                    <div key={g.title}>
                      <div className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{g.title}</div>
                      <div className="grid grid-cols-1 gap-1.5">
                        {g.items.map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            disabled={running}
                            onClick={() => select({ wallet: a.id })}
                            className={cn(
                              "flex items-center gap-2.5 rounded-md border-[3px] px-2.5 py-1.5 text-left text-sm font-bold",
                              wallet?.id === a.id ? "border-black bg-yellow shadow-[3px_3px_0_0_var(--shadow)]" : "border-black/30 bg-white hover:border-black",
                              !a.detected && "opacity-60"
                            )}
                          >
                            <WalletIcon wallet={a} className="size-6" />
                            <span className="flex-1 truncate">{a.name}</span>
                            {a.simulated && <Badge variant="orange" className="text-[9px]">Sim</Badge>}
                            {!a.detected && <Badge variant="outline" className="text-[9px]">Missing</Badge>}
                          </button>
                        ))}
                      </div>
                    </div>
                  )
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">3 · Options</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm font-semibold">
              <div className="space-y-1.5">
                <Label htmlFor="msg">Message to sign</Label>
                <Input id="msg" value={message} onChange={(e) => setMessage(e.target.value)} disabled={running} />
              </div>
              <label className="flex items-center justify-between">
                Stop on first failure <Switch checked={stopOnFail} onCheckedChange={setStopOnFail} disabled={running} />
              </label>
              <label className="flex items-center justify-between">
                Disconnect after test <Switch checked={disconnectAfter} onCheckedChange={setDisconnectAfter} disabled={running} />
              </label>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-5">
          <Card className="bg-yellow">
            <CardContent className="flex flex-wrap items-center gap-4">
              {wallet ? <WalletIcon wallet={wallet} className="size-12" /> : null}
              <div className="min-w-0 flex-1">
                <div className="font-display text-2xl uppercase">{wallet?.name ?? "No wallet selected"}</div>
                <div className="text-xs font-bold">
                  on {cfg.label} {cfg.network}
                  {wallet?.simulated && ` · scenario: ${SCENARIOS.find((s) => s.id === w.scenario)?.label}`}
                  {testedAddress && ` · ${shortAddress(testedAddress, 6)}`}
                </div>
              </div>
              <Button variant="outline" onClick={() => { setSteps(blankSteps()); setLog([]) }} disabled={running}>
                <RotateCcw strokeWidth={3} /> Reset
              </Button>
              {summary.done && summary.fail === 0 && wallet && testedAddress && (
                <Button
                  variant="lime"
                  onClick={() => w.connect(chain, wallet.id).then(() => write(`⇢ ${wallet.name} is now the app's ${cfg.label} wallet`)).catch((e) => write(`✗ use in app: ${(e as Error).message}`))}
                >
                  <Plug strokeWidth={3} /> Use in app
                </Button>
              )}
              <Button size="lg" variant="ink" disabled={!wallet || running} onClick={() => wallet && run(wallet)} className="shadow-[3px_3px_0_0_var(--color-white)]">
                {running ? <Loader2 className="animate-spin" strokeWidth={3} /> : <Play strokeWidth={3} />}
                {running ? "Running…" : "Run test"}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Checks</CardTitle>
              {summary.done && (
                <div className="flex gap-1.5">
                  <Badge variant="lime">{summary.pass} pass</Badge>
                  {summary.warn > 0 && <Badge variant="orange">{summary.warn} warn</Badge>}
                  {summary.fail > 0 && <Badge variant="destructive">{summary.fail} fail</Badge>}
                </div>
              )}
            </CardHeader>
            <CardContent className="space-y-2">
              {STEPS.map((s, i) => {
                const st = steps[s.id]
                return (
                  <div key={s.id} className="flex items-start gap-3 rounded-md border-[3px] border-black bg-white p-2.5">
                    <div className={cn("flex size-7 shrink-0 items-center justify-center rounded-sm border-2 border-black", statusStyle[st.status])}>
                      <StatusIcon s={st.status} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-sm font-bold">
                        <span>
                          {i + 1}. {s.label}
                        </span>
                        {st.ms !== undefined && <span className="font-mono text-[11px] text-muted-foreground">{st.ms}ms</span>}
                      </div>
                      <div className={cn("break-words text-xs font-semibold", st.status === "fail" ? "text-red" : "text-muted-foreground")}>
                        {st.detail ?? s.hint}
                      </div>
                    </div>
                  </div>
                )
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Log</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => setLog([])}>Clear</Button>
            </CardHeader>
            <CardContent>
              <div ref={logRef} className="h-48 overflow-y-auto rounded-md border-[3px] border-black bg-black p-3 font-mono text-[11px] leading-relaxed text-lime">
                {log.length === 0 ? <span className="text-white/50">Run a test to see output…</span> : log.map((l, i) => <div key={i}>{l}</div>)}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

function blankSteps(): Record<StepId, StepState> {
  return Object.fromEntries(STEPS.map((s) => [s.id, { status: "idle" }])) as Record<StepId, StepState>
}
