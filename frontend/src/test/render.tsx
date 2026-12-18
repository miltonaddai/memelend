import type { ReactElement } from "react"
import { MemoryRouter } from "react-router-dom"
import { render } from "@testing-library/react"

import { WalletProvider } from "@/lib/wallet/WalletContext"
import { CHAINS } from "@/lib/wallet/chains"
import { createSimulatedAdapters } from "@/lib/wallet/simulated"
import type { ChainId } from "@/lib/wallet/types"

/** Render inside the router + wallet provider, like the real app. */
export function renderApp(ui: ReactElement, { route = "/" }: { route?: string } = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <WalletProvider>{ui}</WalletProvider>
    </MemoryRouter>
  )
}

const sims = createSimulatedAdapters(() => "success")

/** Address a simulated wallet gets on a chain (also creates its gas-funded ledger account). */
export async function simAddress(walletId: string, chain: ChainId) {
  const adapter = sims.find((a) => a.id === walletId)!
  return (await adapter.connect(CHAINS[chain], { silent: true })).address
}

/** Persist wallet state so <WalletProvider> restores these connections on mount, as after a reload. */
export function seedWallet(opts: { testMode?: boolean; connections?: Partial<Record<ChainId, { walletId: string; address: string }>> }) {
  localStorage.setItem(
    "memelend.wallet.v1",
    JSON.stringify({ testMode: opts.testMode ?? true, scenario: "success", connections: opts.connections ?? {} })
  )
}
