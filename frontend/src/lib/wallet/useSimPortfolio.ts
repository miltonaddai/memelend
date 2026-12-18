import { useMemo } from "react"

import type { ChainId, Connection } from "./types"
import { CHAIN_ORDER } from "./chains"
import { NATIVE_USD, derive, toPosition, tokenPrice, useLedger, type SimAccount } from "./ledger"
import { useWallet } from "./WalletContext"

export interface SimHolding {
  chain: ChainId
  address: string
  walletName: string
  account: SimAccount
  tokensUsd: number
  nativeUsd: number
}

/**
 * Live portfolio of the connected *simulated* wallets (test mode).
 * `live` is false when no simulated wallet is connected: pages fall back to demo data.
 */
export function useSimPortfolio() {
  const w = useWallet()
  const ledger = useLedger()

  return useMemo(() => {
    const conns = CHAIN_ORDER.map((c) => w.connections[c]).filter((c): c is Connection => !!c?.simulated)
    const live = w.testMode && conns.length > 0
    const addrs = new Set(conns.map((c) => `${c.chain}:${c.address}`))
    const owner = w.connections.robinhood?.simulated ? w.connections.robinhood.address : undefined

    const simPositions = ledger.positions.filter(
      (p) => (owner && p.owner === owner) || addrs.has(`${p.collateralChain}:${p.collateralAddress}`)
    )
    const positions = simPositions.map(toPosition)
    const activity = ledger.activity.filter((a) => addrs.has(`${a.chain}:${a.address}`))

    const holdings: SimHolding[] = conns.map((c) => {
      const account = ledger.accounts[`${c.chain}:${c.address}`] ?? { native: 0, tokens: {} }
      const tokensUsd = Object.entries(account.tokens).reduce((s, [sym, v]) => s + v * tokenPrice(sym), 0)
      return { chain: c.chain, address: c.address, walletName: c.walletName, account, tokensUsd, nativeUsd: account.native * NATIVE_USD[c.chain] }
    })

    const walletUsd = holdings.reduce((s, h) => s + h.tokensUsd + h.nativeUsd, 0)
    const collateralUsd = simPositions.reduce((s, p) => s + derive(p).collateralUsd, 0)
    const debt = simPositions.reduce((s, p) => s + p.debt, 0)
    const borrowPower = simPositions.reduce((s, p) => s + Math.max(0, derive(p).maxBorrow - p.debt), 0)

    return { live, owner, positions, simPositions, activity, holdings, walletUsd, collateralUsd, debt, borrowPower, netWorth: walletUsd + collateralUsd - debt }
  }, [w.connections, w.testMode, ledger])
}
