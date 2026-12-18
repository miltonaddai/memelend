// @vitest-environment jsdom
import { useEffect, useState } from "react"
import { beforeEach, describe, expect, it } from "vitest"
import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { FundingForm } from "./FundingForm"
import { ConnectWalletDialog } from "./ConnectWalletDialog"
import { TradeDialog } from "./TradeDialog"
import { renderApp, seedWallet, simAddress } from "@/test/render"
import { useWallet } from "@/lib/wallet/WalletContext"
import { fund, getAccount, resetLedger, tokenBalance, type Funding } from "@/lib/wallet/ledger"

beforeEach(() => resetLedger())

describe("FundingForm", () => {
  function Harness({ initial }: { initial: Funding }) {
    const [value, setValue] = useState(initial)
    return (
      <>
        <FundingForm chain="solana" value={value} onChange={setValue} />
        <output data-testid="value">{JSON.stringify(value)}</output>
      </>
    )
  }
  const value = () => JSON.parse(screen.getByTestId("value").textContent!)

  it("asks only for gas money and USDC, not memecoins", () => {
    render(<Harness initial={{ native: 5, tokens: { USDC: 10_000 } }} />)
    expect(screen.getByLabelText("SOL gas balance")).toHaveValue(5)
    expect(screen.getByLabelText("USDC balance")).toHaveValue(10_000)
    expect(screen.queryByLabelText(/WIF|BONK/)).toBeNull()
    expect(screen.getAllByRole("spinbutton")).toHaveLength(2)
  })

  it("applies presets and keeps tokens already held", async () => {
    render(<Harness initial={{ native: 5, tokens: { USDC: 0, WIF: 123 } }} />)
    await userEvent.click(screen.getByRole("button", { name: "25 SOL" }))
    await userEvent.click(screen.getByRole("button", { name: "$50K" }))
    expect(value()).toEqual({ native: 25, tokens: { USDC: 50_000, WIF: 123 } })
  })
})

function OpenConnect({ chain }: { chain: "robinhood" | "solana" | "base" }) {
  const w = useWallet()
  useEffect(() => w.openConnect(chain), []) // eslint-disable-line react-hooks/exhaustive-deps
  return <ConnectWalletDialog />
}

describe("ConnectWalletDialog", () => {
  it("connects a simulated wallet with the chosen starting balance and shows no logos", async () => {
    seedWallet({ testMode: true })
    renderApp(<OpenConnect chain="robinhood" />)
    const dialog = await screen.findByRole("dialog")
    expect(dialog.querySelectorAll("img")).toHaveLength(0)

    fireEvent.change(within(dialog).getByLabelText("ETH gas balance"), { target: { value: "1" } })
    fireEvent.change(within(dialog).getByLabelText("USDC balance"), { target: { value: "2500" } })
    await userEvent.click(within(dialog).getByRole("button", { name: /MetaMask/ }))

    expect(await within(dialog).findByText("Simulated holdings", {}, { timeout: 3000 })).toBeInTheDocument()
    expect(within(dialog).getByText("2,500 USDC")).toBeInTheDocument()
    const address = await simAddress("sim:metamask", "robinhood")
    expect(getAccount("robinhood", address)).toEqual({ native: 1, tokens: { USDC: 2500 } })
  })

  it("hides simulated wallets when test mode is off", async () => {
    seedWallet({ testMode: false })
    renderApp(<OpenConnect chain="solana" />)
    const dialog = await screen.findByRole("dialog")
    expect(within(dialog).queryByText(/Starting balance/)).toBeNull()
    expect(within(dialog).queryByRole("button", { name: /Phantom.*Sim/ })).toBeNull()
    expect(within(dialog).getByText(/No wallet extension found/)).toBeInTheDocument()
  })
})

describe("TradeDialog", () => {
  it("prompts to connect when no wallet is on the token's chain", async () => {
    seedWallet({ testMode: true })
    renderApp(<TradeDialog symbol="WIF" onClose={() => {}} />)
    expect(await screen.findByText(/Connect a Solana wallet to buy WIF/)).toBeInTheDocument()
  })

  it("buys a memecoin with USDC from a simulated wallet", async () => {
    const address = await simAddress("sim:phantom", "solana")
    fund("solana", address, { native: 3, tokens: { USDC: 20_000 } })
    seedWallet({ testMode: true, connections: { solana: { walletId: "sim:phantom", address } } })
    renderApp(<TradeDialog symbol="WIF" onClose={() => {}} />)

    const input = await screen.findByLabelText("Amount of USDC", {}, { timeout: 3000 })
    fireEvent.change(input, { target: { value: "15000" } })
    await userEvent.click(screen.getByRole("button", { name: "Buy WIF" }))

    expect(await screen.findByText(/Bought ✓/)).toBeInTheDocument()
    expect(tokenBalance("solana", address, "USDC")).toBe(5_000)
    expect(tokenBalance("solana", address, "WIF")).toBeGreaterThan(8_000)
    expect(screen.getByRole("link", { name: "Use as collateral" })).toHaveAttribute("href", "/borrow?asset=WIF")
  })

  it("blocks buys larger than the balance", async () => {
    const address = await simAddress("sim:phantom", "solana")
    fund("solana", address, { native: 3, tokens: { USDC: 100 } })
    seedWallet({ testMode: true, connections: { solana: { walletId: "sim:phantom", address } } })
    renderApp(<TradeDialog symbol="WIF" onClose={() => {}} />)

    fireEvent.change(await screen.findByLabelText("Amount of USDC", {}, { timeout: 3000 }), { target: { value: "500" } })
    expect(screen.getByText(/Not enough USDC/)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Buy WIF" })).toBeDisabled()
  })
})
