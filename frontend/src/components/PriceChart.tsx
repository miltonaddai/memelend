import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { cn, compact, price as fmtPrice } from "@/lib/utils"
import { formatTime, type Candle, type Range } from "@/lib/priceHistory"

export interface RefLine {
  label: string
  value: number
}

/** Width of an element, kept up to date with ResizeObserver. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)))
    ro.observe(el)
    setWidth(Math.round(el.getBoundingClientRect().width))
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}

const AXIS_W = 78
const PAD_L = 6
const PAD_T = 14
const GAP = 14
const TIME_H = 22

/**
 * Price (area line) over volume (bars): two plots with their own y-axis, one shared x-axis,
 * crosshair and tooltip. Colours come from currentColor so the chart follows the theme.
 */
export function PriceChart({
  candles,
  range,
  refLines = [],
  className,
}: {
  candles: Candle[]
  range: Range
  refLines?: RefLine[]
  className?: string
}) {
  const [wrapRef, width] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)

  const compactLayout = width > 0 && width < 520
  const priceH = compactLayout ? 190 : 260
  const volH = compactLayout ? 56 : 72
  const height = PAD_T + priceH + GAP + volH + TIME_H
  const plotW = Math.max(0, width - PAD_L - AXIS_W)

  const geo = useMemo(() => {
    const n = candles.length
    const prices = candles.map((c) => c.price)
    const refs = refLines.filter((r) => r.value > 0)
    // Scale to the price alone; a reference line outside it is pinned to the edge instead.
    let lo = Math.min(...prices)
    let hi = Math.max(...prices)
    const pad = (hi - lo) * 0.08 || hi * 0.05
    lo = Math.max(0, lo - pad)
    hi += pad
    const step = n > 1 ? plotW / (n - 1) : plotW
    const x = (i: number) => PAD_L + i * step
    const y = (p: number) => PAD_T + (1 - (p - lo) / (hi - lo)) * priceH
    const pts = candles.map((c, i) => [x(i), y(c.price)] as const)
    const line = pts.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)},${py.toFixed(1)}`).join("")
    const base = PAD_T + priceH
    const area = `${line}L${x(n - 1).toFixed(1)},${base}L${x(0).toFixed(1)},${base}Z`
    const yTicks = Array.from({ length: 5 }, (_, k) => lo + ((hi - lo) * k) / 4)

    const volTop = PAD_T + priceH + GAP
    const vMax = Math.max(...candles.map((c) => c.volume)) || 1
    const barW = Math.max(1, Math.min(24, step - 2))
    const bars = candles.map((c, i) => {
      const h = Math.max(1, (c.volume / vMax) * volH)
      const bx = x(i) - barW / 2
      const by = volTop + volH - h
      const r = Math.min(4, barW / 2, h)
      // Rounded at the data end (top), square at the baseline.
      return `M${bx},${volTop + volH}V${by + r}Q${bx},${by} ${bx + r},${by}H${bx + barW - r}Q${bx + barW},${by} ${bx + barW},${by + r}V${volTop + volH}Z`
    })
    const tickEvery = Math.max(1, Math.ceil(n / (compactLayout ? 4 : 6)))
    const xTicks = candles.map((_, i) => i).filter((i) => (n - 1 - i) % tickEvery === 0)
    return { x, y, line, area, yTicks, bars, volTop, vMax, xTicks, step, refs }
  }, [candles, refLines, plotW, priceH, volH, compactLayout])

  const n = candles.length
  const active = hover ?? null
  const pick = (clientX: number, rect: DOMRect) => {
    const px = clientX - rect.left - PAD_L
    return Math.min(n - 1, Math.max(0, Math.round(px / (geo.step || 1))))
  }
  const onMove = (e: PointerEvent<SVGRectElement>) => setHover(pick(e.clientX, e.currentTarget.getBoundingClientRect()))
  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault()
      setHover((h) => Math.min(n - 1, Math.max(0, (h ?? n - 1) + (e.key === "ArrowRight" ? 1 : -1))))
    } else if (e.key === "Home") setHover(0)
    else if (e.key === "End") setHover(n - 1)
    else if (e.key === "Escape") setHover(null)
  }

  const first = candles[0]
  const last = candles[n - 1]
  const tip = active != null ? candles[active] : null
  const tipX = active != null ? geo.x(active) : 0
  const tipLeft = tipX > width / 2

  return (
    <div ref={wrapRef} className={cn("relative w-full select-none text-black", className)}>
      {width > 0 && n > 1 && (
        <svg
          width={width}
          height={height}
          role="img"
          tabIndex={0}
          aria-label={`Price chart, ${n} points from ${formatTime(first.t, range, true)} (${fmtPrice(first.price)}) to ${formatTime(last.t, range, true)} (${fmtPrice(last.price)}). Use the arrow keys to read each point.`}
          onKeyDown={onKey}
          onFocus={() => setHover((h) => h ?? n - 1)}
          onBlur={() => setHover(null)}
          className="block rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-yellow"
        >
          {/* Gridlines and price axis */}
          {geo.yTicks.map((v, k) => (
            <g key={k}>
              <line x1={PAD_L} x2={PAD_L + plotW} y1={geo.y(v)} y2={geo.y(v)} stroke="currentColor" strokeOpacity={0.12} strokeWidth={1} />
              <text x={PAD_L + plotW + 8} y={geo.y(v)} dy="0.32em" className="fill-muted-foreground text-[10px] font-bold tabular-nums">
                {fmtPrice(v)}
              </text>
            </g>
          ))}

          {/* Price area + line */}
          <path d={geo.area} fill="currentColor" fillOpacity={0.08} />
          <path d={geo.line} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

          {/* Reference lines (e.g. your liquidation price) */}
          {geo.refs.map((r) => {
            const top = PAD_T
            const bottom = PAD_T + priceH
            const raw = geo.y(r.value)
            const below = raw > bottom
            const above = raw < top
            const ry = Math.min(bottom, Math.max(top, raw))
            return (
              <g key={r.label} className="text-muted-foreground">
                <line x1={PAD_L} x2={PAD_L + plotW} y1={ry} y2={ry} stroke="currentColor" strokeWidth={1.5} strokeDasharray={below || above ? "2 4" : "6 4"} />
                <text x={PAD_L + plotW - 4} y={below ? ry - 5 : above ? ry + 13 : ry - 5} textAnchor="end" className="fill-current text-[10px] font-bold">
                  {below ? "▼ " : above ? "▲ " : ""}
                  {r.label} {fmtPrice(r.value)}
                  {below ? " (below chart)" : above ? " (above chart)" : ""}
                </text>
              </g>
            )
          })}

          {/* Current price marker */}
          <circle cx={geo.x(n - 1)} cy={geo.y(last.price)} r={4} fill="currentColor" stroke="var(--color-white)" strokeWidth={2} />

          {/* Volume */}
          <text x={PAD_L + plotW + 8} y={geo.volTop} dy="0.8em" className="fill-muted-foreground text-[10px] font-bold">
            Vol
          </text>
          <text x={PAD_L + plotW + 8} y={geo.volTop + 14} dy="0.8em" className="fill-muted-foreground text-[10px] font-bold tabular-nums">
            {compact(geo.vMax, "$")}
          </text>
          <line x1={PAD_L} x2={PAD_L + plotW} y1={geo.volTop + volH} y2={geo.volTop + volH} stroke="currentColor" strokeOpacity={0.12} />
          {geo.bars.map((d, i) => (
            <path key={i} d={d} fill="currentColor" fillOpacity={active === i ? 0.9 : 0.32} />
          ))}

          {/* Time axis */}
          {geo.xTicks.map((i) => (
            <text key={i} x={geo.x(i)} y={height - 6} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} className="fill-muted-foreground text-[10px] font-bold">
              {formatTime(candles[i].t, range)}
            </text>
          ))}

          {/* Crosshair */}
          {active != null && (
            <g pointerEvents="none">
              <line x1={tipX} x2={tipX} y1={PAD_T} y2={geo.volTop + volH} stroke="currentColor" strokeOpacity={0.5} strokeWidth={1} />
              <circle cx={tipX} cy={geo.y(candles[active].price)} r={5} fill="currentColor" stroke="var(--color-white)" strokeWidth={2} />
            </g>
          )}

          {/* Hit area: the whole plot, so the pointer only has to find the time */}
          <rect
            x={PAD_L}
            y={PAD_T}
            width={plotW}
            height={geo.volTop + volH - PAD_T}
            fill="transparent"
            style={{ touchAction: "pan-y" }}
            onPointerMove={onMove}
            onPointerDown={onMove}
            onPointerLeave={() => setHover(null)}
          />
        </svg>
      )}

      {tip && (
        <div
          role="status"
          className="pointer-events-none absolute top-2 z-10 rounded-sm border-[3px] border-black bg-white px-2.5 py-1.5 shadow-[3px_3px_0_0_var(--shadow)]"
          style={tipLeft ? { right: width - tipX + 10 } : { left: tipX + 10 }}
        >
          <div className="font-display text-base leading-tight tabular-nums">{fmtPrice(tip.price)}</div>
          <div className="text-[11px] font-bold whitespace-nowrap text-muted-foreground">{formatTime(tip.t, range, true)}</div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-bold whitespace-nowrap">
            <span className="inline-block h-2.5 w-1.5 rounded-[1px] bg-current opacity-40" aria-hidden="true" />
            <span className="tabular-nums">{compact(tip.volume, "$")}</span>
            <span className="text-muted-foreground">volume</span>
          </div>
        </div>
      )}
    </div>
  )
}
