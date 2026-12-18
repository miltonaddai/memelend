import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { spriteFor, spriteRuns } from "@/lib/pixelArt"
import { Badge } from "@/components/ui/badge"
import type { Chain, RiskTier } from "@/data/markets"

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 border-b-[3px] border-black bg-paper px-4 py-4 sm:gap-4 sm:px-6 sm:py-5">
      <div className="min-w-0">
        <h1 className="font-display text-3xl uppercase leading-none break-words sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-3xl text-sm font-medium text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-3 [&>*]:flex-1 sm:[&>*]:flex-none">{actions}</div>}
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
    <div className={cn("min-w-0 rounded-md border-[3px] border-black p-3 shadow-[4px_4px_0_0_var(--shadow)] sm:p-4", tones[tone], className)}>
      <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-widest opacity-80">
        {label}
        {icon}
      </div>
      <div className="mt-2 font-display text-xl leading-none break-words min-[400px]:text-2xl sm:text-3xl">{value}</div>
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
  const s = size === "lg" ? "size-12 p-[3px]" : size === "sm" ? "size-7 p-px" : "size-9 p-[2px]"
  const sprite = spriteFor(symbol)
  return (
    <div
      role="img"
      aria-label={`${symbol} logo`}
      title={`${symbol} · ${sprite.name}`}
      className={cn("flex shrink-0 items-center justify-center rounded-sm border-[3px] border-black", s)}
      style={{ backgroundColor: themed(color) }}
    >
      <svg viewBox="0 0 12 12" shapeRendering="crispEdges" className="size-full" aria-hidden="true">
        {spriteRuns(sprite).map((r) => (
          <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
        ))}
      </svg>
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
