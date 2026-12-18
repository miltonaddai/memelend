// @vitest-environment jsdom
import { describe, expect, it } from "vitest"
import { Route, Routes } from "react-router-dom"
import { screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import Markets from "./Markets"
import Token from "./Token"
import { renderApp } from "@/test/render"

function renderAt(route: string) {
  return renderApp(
    <Routes>
      <Route path="/markets" element={<Markets />} />
      <Route path="/markets/:symbol" element={<Token />} />
    </Routes>,
    { route }
  )
}

describe("token page", () => {
  it("shows the token, its price, risk profile and the chart's range controls", () => {
    renderAt("/markets/WIF")
    expect(screen.getByRole("heading", { name: "WIF" })).toBeInTheDocument()
    expect(screen.getByText(/dogwifhat · mascot: Top-hat pup/)).toBeInTheDocument()
    expect(screen.getByText("Risk profile")).toBeInTheDocument()
    expect(screen.getByText("Simulated history")).toBeInTheDocument()
    expect(screen.getByRole("tab", { name: "7D" })).toHaveAttribute("aria-selected", "true")
    expect(screen.getByRole("link", { name: /Borrow/ })).toHaveAttribute("href", "/borrow?asset=WIF")
  })

  it("switches range and offers the data as a table", async () => {
    renderAt("/markets/WIF")
    await userEvent.click(screen.getByRole("tab", { name: "24H" }))
    expect(screen.getByText(/last 24 hours/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole("button", { name: /Show data table/ }))
    const table = screen.getByRole("table")
    expect(within(table).getAllByRole("row")).toHaveLength(26) // header + 25 hourly points
  })

  it("marks the demo position's liquidation price", () => {
    renderAt("/markets/WIF")
    expect(screen.getByText("Your WIF positions")).toBeInTheDocument()
    expect(screen.getByText("POS-1042")).toBeInTheDocument()
  })

  it("blocks borrowing for ineligible tokens", () => {
    renderAt("/markets/RUGLET")
    expect(screen.getByRole("button", { name: /Borrow/ })).toBeDisabled()
    expect(screen.getByText(/can't be used as collateral yet/)).toBeInTheDocument()
  })

  it("opens when a token is clicked on Markets", async () => {
    renderAt("/markets")
    await userEvent.click(screen.getAllByRole("link", { name: "BONK details" })[0])
    expect(screen.getByRole("heading", { name: "BONK" })).toBeInTheDocument()
  })

  it("redirects unknown symbols to Markets", () => {
    renderAt("/markets/NOPE")
    expect(screen.getByRole("heading", { name: "Markets" })).toBeInTheDocument()
  })
})
