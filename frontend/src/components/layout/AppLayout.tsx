import { useState } from "react"
import { NavLink, Outlet, Link } from "react-router-dom"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { Activity, BarChart3, Bell, Flame, FlaskConical, HandCoins, LayoutDashboard, Layers, Menu, Moon, MoreHorizontal, Search, Sun, Wallet, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { WalletButton } from "@/components/wallet/WalletButton"
import { ConnectWalletDialog } from "@/components/wallet/ConnectWalletDialog"
import { chainDot } from "@/components/wallet/WalletBits"
import { CHAINS, CHAIN_ORDER } from "@/lib/wallet/chains"
import { useWallet } from "@/lib/wallet/WalletContext"
import { useTheme } from "@/lib/theme"
import { useSimPortfolio } from "@/lib/wallet/useSimPortfolio"
import { usd } from "@/lib/utils"

const nav = [
  { to: "/markets", label: "Markets", icon: Layers },
  { to: "/borrow", label: "Borrow", icon: HandCoins },
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/earn", label: "Earn / Pools", icon: Wallet },
  { to: "/liquidations", label: "Liquidations", icon: Flame },
  { to: "/stats", label: "Stats", icon: BarChart3 },
  { to: "/wallet-test", label: "Wallet Tester", icon: FlaskConical },
]

const ticker = [
  "BONK $0.00002418 ▲4.2%", "WIF $1.842 ▼2.6%", "DEGEN $0.00612 ▲9.8%", "BRETT $0.0418 ▲1.1%",
  "HOODCAT $0.0871 ▲18.3%", "POPCAT $0.392 ▼6.4%", "PEPE $0.00001182 ▲2.1%", "FARTCOIN $0.684 ▼4.3%",
  "ROBINU $0.00316 ▲42.6%", "ORACLE HEARTBEAT 2.0s", "TVL $312.4M", "BORROWERS 684,210",
]

/** Main pages shown in the phone tab bar; the rest live in the menu. */
const tabs = nav.slice(0, 4)

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-2 p-3">
      {nav.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 rounded-md border-[3px] px-3 py-2.5 text-sm font-bold uppercase tracking-wide transition-all",
              isActive
                ? "border-black bg-yellow shadow-[4px_4px_0_0_var(--shadow)]"
                : "border-transparent hover:border-black hover:bg-secondary"
            )
          }
        >
          <Icon className="size-5" strokeWidth={2.5} />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}

function SidebarPanels({ onNavigate }: { onNavigate?: () => void }) {
  const wallet = useWallet()
  const pf = useSimPortfolio()
  return (
    <div className="mt-auto p-3">
      <div className="rounded-md border-[3px] border-black bg-lime p-3 shadow-[4px_4px_0_0_var(--shadow)]">
        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest">
          Your net worth
          {pf.live ? <Badge variant="orange" className="text-[9px]">Sim</Badge> : <Badge variant="outline" className="text-[9px]">Demo</Badge>}
        </div>
        <div className="font-display text-2xl">{pf.live ? usd(pf.netWorth, 0) : "$128,714"}</div>
        <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] font-bold">
          <div className="rounded-sm border-2 border-black bg-white px-2 py-1">
            <div className="text-[9px] uppercase">{pf.live ? "Collateral" : "Supplied"}</div>
            {pf.live ? usd(pf.collateralUsd, 0) : "$158,514"}
          </div>
          <div className="rounded-sm border-2 border-black bg-white px-2 py-1">
            <div className="text-[9px] uppercase">Borrowed</div>
            {pf.live ? usd(pf.debt, 0) : "$29,550"}
          </div>
        </div>
      </div>
      <div className="mt-3 rounded-md border-[3px] border-black bg-black p-3 text-white">
        <div className="text-[10px] font-bold uppercase tracking-widest text-yellow">Supported chains</div>
        <div className="mt-2 flex flex-col gap-1.5">
          {CHAIN_ORDER.map((id) => {
            const conn = wallet.connections[id]
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onNavigate?.()
                  wallet.openConnect(id)
                }}
                className="flex items-center justify-between gap-2 rounded-sm border-2 border-white/30 px-2 py-1 text-left text-[11px] font-bold hover:border-yellow"
              >
                <span className="flex items-center gap-1.5">
                  <span className={cn("size-2.5 rounded-full border-2 border-white", conn ? chainDot[id] : "bg-transparent")} />
                  {CHAINS[id].label}
                </span>
                <span className={cn("text-[10px]", conn ? (wallet.isWrongNetwork(id) ? "text-red" : "text-lime") : "text-white/50")}>
                  {conn ? (wallet.isWrongNetwork(id) ? "Wrong net" : conn.simulated ? "Sim" : "Linked") : "Connect"}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function SearchBox({ className }: { className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2" strokeWidth={3} />
      <Input placeholder="Search token, market or position…" aria-label="Search" className="h-10 pl-9 shadow-[3px_3px_0_0_var(--shadow)]" />
    </div>
  )
}

export function AppLayout() {
  const { resolved, toggle } = useTheme()
  const [menuOpen, setMenuOpen] = useState(false)
  const close = () => setMenuOpen(false)

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-background">
      {/* Top bar */}
      <header className="flex h-14 shrink-0 items-center gap-2 border-b-[3px] border-black bg-yellow px-3 sm:h-16 sm:gap-4 sm:px-5">
        <Button
          variant="outline"
          size="icon"
          className="lg:hidden"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
        >
          <Menu strokeWidth={3} />
        </Button>
        <Link to="/markets" className="flex min-w-0 items-center gap-2 sm:gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-sm border-[3px] border-black bg-black font-display text-lg text-yellow shadow-[3px_3px_0_0_var(--color-white)] sm:size-10 sm:text-xl">
            M
          </div>
          <div className="hidden leading-none min-[440px]:block">
            <div className="font-display text-xl uppercase sm:text-2xl">MemeLend</div>
            <div className="mt-1 hidden text-[10px] font-bold uppercase tracking-widest sm:block">Borrow against your memes</div>
          </div>
        </Link>
        <Badge variant="ink" className="ml-2 hidden xl:inline-flex">Robinhood Chain · Testnet mock</Badge>

        <SearchBox className="mx-auto hidden w-full max-w-md lg:block" />

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-2 rounded-sm border-[3px] border-black bg-white px-3 py-1.5 text-xs font-bold shadow-[3px_3px_0_0_var(--shadow)] 2xl:flex">
            <Activity className="size-4" strokeWidth={3} />
            <span className="inline-block size-2.5 animate-blink rounded-full border-2 border-black bg-lime" />
            Oracle live · 2s
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={toggle}
            aria-label={resolved === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={resolved === "dark" ? "Light mode" : "Dark mode"}
          >
            {resolved === "dark" ? <Sun strokeWidth={3} /> : <Moon strokeWidth={3} />}
          </Button>
          <Button variant="outline" size="icon" aria-label="Notifications" className="hidden sm:inline-flex">
            <Bell strokeWidth={3} />
          </Button>
          <WalletButton />
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Sidebar (desktop) */}
        <aside className="hidden w-60 shrink-0 flex-col overflow-y-auto border-r-[3px] border-black bg-white lg:flex">
          <NavLinks />
          <SidebarPanels />
        </aside>

        {/* Main */}
        <main className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto">
          <Outlet />
        </main>
      </div>

      {/* Menu drawer (phones and tablets) */}
      <DialogPrimitive.Root open={menuOpen} onOpenChange={setMenuOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-[rgb(0_0_0/0.65)] lg:hidden" />
          <DialogPrimitive.Content className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left fixed inset-y-0 left-0 z-50 flex w-[min(20rem,85vw)] flex-col overflow-y-auto border-r-[3px] border-black bg-white shadow-[6px_0_0_0_var(--shadow)] duration-200 lg:hidden">
            <div className="flex items-center justify-between border-b-[3px] border-black bg-yellow px-3 py-2.5">
              <DialogPrimitive.Title className="font-display text-xl uppercase">Menu</DialogPrimitive.Title>
              <DialogPrimitive.Description className="sr-only">Navigate MemeLend</DialogPrimitive.Description>
              <DialogPrimitive.Close asChild>
                <Button variant="outline" size="icon" aria-label="Close menu">
                  <X strokeWidth={3} />
                </Button>
              </DialogPrimitive.Close>
            </div>
            <div className="p-3 pb-0 lg:hidden">
              <SearchBox />
            </div>
            <NavLinks onNavigate={close} />
            <SidebarPanels onNavigate={close} />
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <ConnectWalletDialog />

      {/* Tab bar (phones) */}
      <nav aria-label="Primary" className="grid shrink-0 grid-cols-5 border-t-[3px] border-black bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {tabs.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                "flex flex-col items-center gap-0.5 border-r-2 border-black/15 py-2 text-[10px] font-bold uppercase",
                isActive && "bg-yellow text-black"
              )
            }
          >
            <Icon className="size-5" strokeWidth={2.5} />
            {label.split(" ")[0]}
          </NavLink>
        ))}
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="flex flex-col items-center gap-0.5 py-2 text-[10px] font-bold uppercase"
        >
          <MoreHorizontal className="size-5" strokeWidth={2.5} />
          More
        </button>
      </nav>

      {/* Ticker footer */}
      <footer className="hidden h-8 shrink-0 items-center overflow-hidden border-t-[3px] border-black bg-black text-white md:flex">
        <div className="flex w-max animate-ticker gap-8 whitespace-nowrap px-4 text-xs font-bold uppercase tracking-wider">
          {[...ticker, ...ticker].map((t, i) => (
            <span key={i} className={cn(t.includes("▼") ? "text-orange" : "text-yellow")}>
              {t}
            </span>
          ))}
        </div>
      </footer>
    </div>
  )
}
