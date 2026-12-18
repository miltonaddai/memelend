import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import type { Chain, RiskTier } from "@/data/markets"

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b-[3px] border-black bg-paper px-6 py-5">
      <div>
        <h1 className="font-display text-4xl uppercase leading-none">{title}</h1>
        {subtitle && <p className="mt-2 max-w-3xl text-sm font-medium text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-3">{actions}</div>}
    </div>
  )
}

export function StatTile({
  label,
  value,
  hint,
  tone = "white",
  icon,
  className,
}: {
  label: string
  value: ReactNode
  hint?: ReactNode
  tone?: "white" | "yellow" | "lime" | "orange" | "red" | "ink"
  icon?: ReactNode
  className?: string
}) {
  const tones = {
    white: "bg-white text-black",
    yellow: "bg-yellow text-black",
    lime: "bg-lime text-black",
    orange: "bg-orange text-black",
    red: "bg-red text-white",
    ink: "bg-black text-white",
  }
  return (
    <div className={cn("rounded-md border-[3px] border-black p-4 shadow-[4px_4px_0_0_var(--shadow)]", tones[tone], className)}>
      <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-widest opacity-80">
        {label}
        {icon}
      </div>
      <div className="mt-2 font-display text-3xl leading-none">{value}</div>
      {hint && <div className="mt-2 text-xs font-semibold opacity-80">{hint}</div>}
    </div>
  )
}

const chainTone: Record<Chain, "lime" | "orange" | "default"> = {
  Robinhood: "lime",
  Solana: "orange",
  Base: "default",
}

export function ChainBadge({ chain, className }: { chain: Chain; className?: string }) {
  return (
    <Badge variant={chainTone[chain]} className={className}>
      {chain === "Robinhood" ? "RH Chain" : chain}
    </Badge>
  )
}

export function TokenIcon({ symbol, color, size = "md" }: { symbol: string; color: string; size?: "sm" | "md" | "lg" }) {
  const s = size === "lg" ? "size-12 text-sm" : size === "sm" ? "size-7 text-[9px]" : "size-9 text-[10px]"
  return (
    <div
      className={cn("flex shrink-0 items-center justify-center rounded-sm border-[3px] border-black font-display uppercase text-black", s)}
      style={{ backgroundColor: themed(color) }}
    >
      {symbol.slice(0, 3)}
    </div>
  )
}

export function TierBadge({ tier }: { tier: RiskTier }) {
  const v = tier === "Blue-chip meme" ? "lime" : tier === "Established" ? "default" : tier === "New" ? "orange" : "destructive"
  return <Badge variant={v}>{tier}</Badge>
}

export function ScoreBar({ score }: { score: number }) {
  const color = score >= 75 ? "bg-lime" : score >= 50 ? "bg-yellow" : score >= 30 ? "bg-orange" : "bg-red"
  return (
    <div className="flex items-center gap-2">
      <div className="h-3 w-16 overflow-hidden rounded-sm border-2 border-black bg-white">
        <div className={cn("h-full border-r-2 border-black", color)} style={{ width: `${score}%` }} />
      </div>
      <span className="w-6 text-right font-bold tabular-nums">{score}</span>
    </div>
  )
}

/** Map the brand yellow in data colours to the theme's yellow (softer gold in dark mode). */
export function themed(color: string) {
  return color.toUpperCase() === "#FACC15" ? "var(--yellow)" : color
}

export function healthTone(h: number) {
  if (h < 1.05) return { color: "#EF4444", label: "Critical", variant: "destructive" as const }
  if (h < 1.3) return { color: "#F97316", label: "At risk", variant: "orange" as const }
  if (h < 1.8) return { color: "var(--yellow)", label: "Moderate", variant: "default" as const }
  return { color: "#84CC16", label: "Healthy", variant: "lime" as const }
}
