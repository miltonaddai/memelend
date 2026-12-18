import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react"

import type { ChainId, Connection, TestScenario, WalletAdapter } from "./types"
import { CHAINS, CHAIN_ORDER } from "./chains"
import { walletRegistry } from "./registry"
import { createSimulatedAdapters } from "./simulated"
import { normalizeError } from "./evm"
import { fund, type Funding } from "./ledger"

const STORAGE_KEY = "memelend.wallet.v1"

interface Persisted {
  testMode: boolean
  scenario: TestScenario
  connections: Partial<Record<ChainId, Pick<Connection, "walletId" | "address">>>
}

function load(): Persisted {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return { testMode: false, scenario: "success", connections: {}, ...JSON.parse(raw) }
  } catch {
    /* ignore */
  }
  return { testMode: false, scenario: "success", connections: {} }
}

type ChainStatus = { connecting?: string; switching?: boolean; error?: string }

interface WalletContextValue {
  testMode: boolean
  setTestMode(on: boolean): void
  scenario: TestScenario
  setScenario(s: TestScenario): void

  /** All wallets that can be used right now (real, not-installed suggestions, and simulated when in test mode) */
  wallets: WalletAdapter[]
  walletsFor(chain: ChainId): WalletAdapter[]
  getAdapter(id: string): WalletAdapter | undefined

  connections: Partial<Record<ChainId, Connection>>
  status: Partial<Record<ChainId, ChainStatus>>
  isWrongNetwork(chain: ChainId): boolean

  /** For simulated wallets, `funding` sets the account's starting balances (gas + tokens). */
  connect(chain: ChainId, walletId: string, opts?: { funding?: Funding }): Promise<Connection>
  disconnect(chain: ChainId): Promise<void>
  switchNetwork(chain: ChainId): Promise<void>
  signMessage(chain: ChainId, message: string): Promise<string>
  getBalance(chain: ChainId): Promise<bigint>

  dialog: { open: boolean; chain: ChainId }
  openConnect(chain?: ChainId): void
  setDialogOpen(open: boolean): void
}

const Ctx = createContext<WalletContextValue | null>(null)

export function WalletProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(load)
  const [testMode, setTestModeState] = useState(initial.testMode)
  const [scenario, setScenario] = useState<TestScenario>(initial.scenario)
  const [connections, setConnections] = useState<Partial<Record<ChainId, Connection>>>({})
  const [status, setStatus] = useState<Partial<Record<ChainId, ChainStatus>>>({})
  const [dialog, setDialog] = useState<{ open: boolean; chain: ChainId }>({ open: false, chain: "robinhood" })

  const scenarioRef = useRef(scenario)
  useEffect(() => {
    scenarioRef.current = scenario
  }, [scenario])
  const [simulated] = useState(() => createSimulatedAdapters(() => scenarioRef.current))

  const real = useSyncExternalStore(walletRegistry.subscribe, walletRegistry.getSnapshot)
  const wallets = useMemo(() => (testMode ? [...simulated, ...real] : real), [testMode, simulated, real])

  const getAdapter = useCallback((id: string) => [...simulated, ...real].find((w) => w.id === id), [simulated, real])
  const walletsFor = useCallback((chain: ChainId) => wallets.filter((w) => w.family === CHAINS[chain].family), [wallets])

  const patchStatus = (chain: ChainId, s: ChainStatus | undefined) => setStatus((prev) => ({ ...prev, [chain]: s }))

  /* ---------- persistence ---------- */
  const pending = useRef<Persisted["connections"]>(initial.connections)
  useEffect(() => {
    const data: Persisted = {
      testMode,
      scenario,
      connections: Object.fromEntries(
        Object.entries(connections).map(([k, c]) => [k, { walletId: c!.walletId, address: c!.address }])
      ),
    }
    // Keep not-yet-restored entries so a slow-injecting extension doesn't lose its saved session.
    for (const [k, v] of Object.entries(pending.current)) if (v && !(k in data.connections)) data.connections[k as ChainId] = v
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  }, [testMode, scenario, connections])

  /* ---------- silent reconnect of saved sessions ---------- */
  useEffect(() => {
    for (const chain of CHAIN_ORDER) {
      const saved = pending.current[chain]
      if (!saved) continue
      const adapter = getAdapter(saved.walletId)
      if (!adapter?.detected) continue
      if (adapter.simulated && !testMode) continue
      delete pending.current[chain]
      adapter
        .connect(CHAINS[chain], { silent: true })
        .then((res) =>
          setConnections((prev) => ({
            ...prev,
            [chain]: {
              chain,
              walletId: adapter.id,
              walletName: adapter.name,
              walletIcon: adapter.icon,
              address: res.address,
              simulated: adapter.simulated,
              evmChainId: res.evmChainId,
              connectedAt: Date.now(),
            },
          }))
        )
        .catch(() => {
          /* wallet no longer authorises this site: forget it */
        })
    }
  }, [getAdapter, testMode])

  useEffect(() => {
    // Give extensions a few seconds to announce themselves, then drop sessions we couldn't restore.
    const t = setTimeout(() => (pending.current = {}), 5000)
    return () => clearTimeout(t)
  }, [])

  /* ---------- wallet events (account / network changes) ---------- */
  const connectedWalletIds = useMemo(
    () => [...new Set(Object.values(connections).map((c) => c!.walletId))].sort().join("|"),
    [connections]
  )
  useEffect(() => {
    if (!connectedWalletIds) return
    const unsubs = connectedWalletIds.split("|").map((id) => {
      const adapter = getAdapter(id)
      return (
        adapter?.onChange?.((ev) => {
          setConnections((prev) => {
            const next = { ...prev }
            for (const chain of CHAIN_ORDER) {
              const c = next[chain]
              if (!c || c.walletId !== id) continue
              if (ev.disconnected) delete next[chain]
              else
                next[chain] = {
                  ...c,
                  address: ev.accounts?.[0] ?? c.address,
                  evmChainId: ev.evmChainId ?? c.evmChainId,
                }
            }
            return next
          })
        }) ?? (() => {})
      )
    })
    return () => unsubs.forEach((u) => u())
  }, [connectedWalletIds, getAdapter])

  /* ---------- actions ---------- */
  const connect = useCallback(
    async (chain: ChainId, walletId: string, opts?: { funding?: Funding }) => {
      const adapter = getAdapter(walletId)
      if (!adapter) throw new Error(`Unknown wallet ${walletId}`)
      if (adapter.family !== CHAINS[chain].family) throw new Error(`${adapter.name} can't connect to ${CHAINS[chain].label}`)
      patchStatus(chain, { connecting: walletId })
      try {
        const res = await adapter.connect(CHAINS[chain])
        if (adapter.simulated && opts?.funding) fund(chain, res.address, opts.funding)
        const conn: Connection = {
          chain,
          walletId: adapter.id,
          walletName: adapter.name,
          walletIcon: adapter.icon,
          address: res.address,
          simulated: adapter.simulated,
          evmChainId: res.evmChainId,
          connectedAt: Date.now(),
        }
        // Same EVM wallet on another chain: keep its network info in sync.
        setConnections((prev) => {
          const next = { ...prev, [chain]: conn }
          for (const id of CHAIN_ORDER) {
            const c = next[id]
            if (c && id !== chain && c.walletId === adapter.id && res.evmChainId !== undefined) next[id] = { ...c, evmChainId: res.evmChainId }
          }
          return next
        })
        patchStatus(chain, undefined)
        return conn
      } catch (e) {
        const err = normalizeError(e)
        patchStatus(chain, { error: err.message })
        throw err
      }
    },
    [getAdapter]
  )

  const disconnect = useCallback(
    async (chain: ChainId) => {
      const c = connections[chain]
      if (!c) return
      setConnections((prev) => {
        const next = { ...prev }
        delete next[chain]
        return next
      })
      patchStatus(chain, undefined)
      // Only revoke at the wallet if no other chain still uses it.
      const stillUsed = CHAIN_ORDER.some((id) => id !== chain && connections[id]?.walletId === c.walletId)
      if (!stillUsed) await getAdapter(c.walletId)?.disconnect().catch(() => {})
    },
    [connections, getAdapter]
  )

  const isWrongNetwork = useCallback(
    (chain: ChainId) => {
      const c = connections[chain]
      const cfg = CHAINS[chain]
      return !!c && cfg.family === "evm" && c.evmChainId !== cfg.chainId
    },
    [connections]
  )

  const switchNetwork = useCallback(
    async (chain: ChainId) => {
      const c = connections[chain]
      const adapter = c && getAdapter(c.walletId)
      if (!adapter?.switchChain) return
      patchStatus(chain, { switching: true })
      try {
        await adapter.switchChain(CHAINS[chain])
        const evmChainId = (await adapter.getChainId?.()) ?? CHAINS[chain].chainId
        setConnections((prev) => {
          const next = { ...prev }
          for (const id of CHAIN_ORDER) if (next[id]?.walletId === adapter.id) next[id] = { ...next[id]!, evmChainId }
          return next
        })
        patchStatus(chain, undefined)
      } catch (e) {
        patchStatus(chain, { error: normalizeError(e).message })
        throw e
      }
    },
    [connections, getAdapter]
  )

  const signMessage = useCallback(
    async (chain: ChainId, message: string) => {
      const c = connections[chain]
      if (!c) throw new Error(`No wallet connected on ${CHAINS[chain].label}`)
      const adapter = getAdapter(c.walletId)!
      return (await adapter.signMessage(c.address, message)).signature
    },
    [connections, getAdapter]
  )

  const getBalance = useCallback(
    async (chain: ChainId) => {
      const c = connections[chain]
      if (!c) throw new Error(`No wallet connected on ${CHAINS[chain].label}`)
      return getAdapter(c.walletId)!.getBalance(c.address, CHAINS[chain])
    },
    [connections, getAdapter]
  )

  const setTestMode = useCallback((on: boolean) => {
    setTestModeState(on)
    if (!on) {
      setConnections((prev) => Object.fromEntries(Object.entries(prev).filter(([, c]) => !c!.simulated)))
    }
  }, [])

  const value: WalletContextValue = {
    testMode,
    setTestMode,
    scenario,
    setScenario,
    wallets,
    walletsFor,
    getAdapter,
    connections,
    status,
    isWrongNetwork,
    connect,
    disconnect,
    switchNetwork,
    signMessage,
    getBalance,
    dialog,
    openConnect: (chain) => setDialog((d) => ({ open: true, chain: chain ?? d.chain })),
    setDialogOpen: (open) => setDialog((d) => ({ ...d, open })),
  }

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useWallet() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error("useWallet must be used inside <WalletProvider>")
  return ctx
}
