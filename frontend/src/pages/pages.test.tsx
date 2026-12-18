// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest"
import { act, renderHook, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import Borrow from "./Borrow"
import Dashboard from "./Dashboard"
import { renderApp, seedWallet, simAddress } from "@/test/render"
import { fund, openPosition, resetLedger, tokenBalance } from "@/lib/wallet/ledger"
import { useTheme } from "@/lib/theme"

beforeEach(() => resetLedger())

async function connectSims(wif: number) {
  const rh = await simAddress("sim:metamask", "robinhood")
  const sol = await simAddress("sim:phantom", "solana")
  fund("robinhood", rh, { native: 1, tokens: { USDC: 100 } })
  fund("solana", sol, { native: 3, tokens: wif ? { WIF: wif } : {} })
  seedWallet({
    testMode: true,
    connections: { robinhood: { walletId: "sim:metamask", address: rh }, solana: { walletId: "sim:phantom", address: sol } },
  })
  return { rh, sol }
}

describe("Borrow", () => {
  it("opens a position from simulated wallets: collateral locked, USDC received", async () => {
    const { rh, sol } = await connectSims(10_000)
    renderApp(<Borrow />, { route: "/borrow?asset=WIF" })

    expect(await screen.findByText(/Balance 10,000 WIF/, {}, { timeout: 3000 })).toBeInTheDocument()
    // amount defaults to 65% of the real balance once the wallet reconnects
    await waitFor(() => expect(document.querySelector("#collateral-amount")).toHaveValue(6_500))
    await userEvent.click(await screen.findByRole("button", { name: /Review deposit & borrow/ }))
    await userEvent.click(screen.getByRole("button", { name: /Sign & confirm/ }))

    expect(await screen.findByText(/Position SIM-\d+ opened/, {}, { timeout: 4000 })).toBeInTheDocument()
    expect(tokenBalance("solana", sol, "WIF")).toBe(3_500)
    expect(tokenBalance("robinhood", rh, "USDC")).toBeGreaterThan(100)
  })

  it("points to Markets when the wallet holds none of the token", async () => {
    await connectSims(0)
    renderApp(<Borrow />, { route: "/borrow?asset=WIF" })
    expect(await screen.findByText(/You don't hold any WIF yet/, {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Buy WIF on Markets" })).toHaveAttribute("href", "/markets")
  })

  it("asks for the collateral chain's wallet first", async () => {
    seedWallet({ testMode: true })
    renderApp(<Borrow />, { route: "/borrow?asset=DEGEN" })
    expect(await screen.findByRole("button", { name: /Connect Base wallet/ })).toBeInTheDocument()
  })
})

describe("Dashboard", () => {
  it("shows demo data without a simulated wallet", () => {
    seedWallet({ testMode: false })
    renderApp(<Dashboard />)
    expect(screen.getByText("Demo data.")).toBeInTheDocument()
    expect(screen.getByText(/POS-1042/)).toBeInTheDocument()
  })

  it("shows the live simulated portfolio and repays from it", async () => {
    const { rh, sol } = await connectSims(10_000)
    const posId = openPosition({ owner: rh, collateralChain: "solana", collateralAddress: sol, symbol: "WIF", amount: 5_000, borrow: 1_000 }).position.id

    renderApp(<Dashboard />)
    expect(await screen.findByText(/live simulated portfolio/i, {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText(new RegExp(posId))).toBeInTheDocument()
    expect(screen.queryByText(/POS-1042/)).toBeNull()

    await userEvent.click(screen.getByRole("button", { name: "Repay" }))
    await userEvent.type(screen.getByPlaceholderText("0.00"), "400")
    await userEvent.click(screen.getByRole("button", { name: /Confirm Repay/ }))
    expect(await screen.findByText(/Repay confirmed/)).toBeInTheDocument()
    expect(tokenBalance("robinhood", rh, "USDC")).toBe(100 + 1_000 - 400)
  })
})

describe("theme", () => {
  it("toggles dark mode and remembers the choice", () => {
    const { result } = renderHook(() => useTheme())
    expect(document.documentElement).not.toHaveClass("dark")
    act(() => result.current.toggle())
    expect(document.documentElement).toHaveClass("dark")
    expect(localStorage.getItem("memelend.theme")).toBe("dark")
    act(() => result.current.setTheme("system"))
    expect(document.documentElement).not.toHaveClass("dark")
  })
})
