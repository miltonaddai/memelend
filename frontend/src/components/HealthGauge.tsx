import { cn } from "@/lib/utils"
import { healthTone } from "@/components/shared"

/** Semi-circular health factor gauge. Range shown: 0 → 3. */
export function HealthGauge({ value, size = 220, className }: { value: number; size?: number; className?: string }) {
  const max = 3
  const v = Math.max(0, Math.min(max, value))
  const cx = 110
  const cy = 110
  const r = 86
  const angle = (t: number) => Math.PI - (t / max) * Math.PI // 180° → 0°
  const pt = (t: number, radius = r) => [cx + radius * Math.cos(angle(t)), cy - radius * Math.sin(angle(t))]
  const arc = (from: number, to: number) => {
    const [x1, y1] = pt(from)
    const [x2, y2] = pt(to)
    return `M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`
  }
  const tone = healthTone(value)
  const [nx, ny] = pt(v, r - 26)
  const ticks = [0, 1, 1.5, 2, 3]

  return (
    <div className={cn("flex flex-col items-center", className)}>
      <svg viewBox="0 0 220 130" width={size} height={(size * 130) / 220} className="h-auto max-w-full">
        <path d={arc(0, 1)} stroke="#EF4444" strokeWidth="22" fill="none" />
        <path d={arc(1, 1.5)} stroke="#F97316" strokeWidth="22" fill="none" />
        <path d={arc(1.5, 2)} style={{ stroke: "var(--yellow)" }} strokeWidth="22" fill="none" />
        <path d={arc(2, 3)} stroke="#84CC16" strokeWidth="22" fill="none" />
        <path d={arc(0, 3)} stroke="currentColor" strokeWidth="3" fill="none" transform="translate(0 -12.5) scale(1)" opacity="0" />
        {/* outlines */}
        <path d={`M ${pt(0, r + 11)[0]} ${pt(0, r + 11)[1]} A ${r + 11} ${r + 11} 0 0 1 ${pt(3, r + 11)[0]} ${pt(3, r + 11)[1]}`} stroke="currentColor" strokeWidth="3" fill="none" />
        <path d={`M ${pt(0, r - 11)[0]} ${pt(0, r - 11)[1]} A ${r - 11} ${r - 11} 0 0 1 ${pt(3, r - 11)[0]} ${pt(3, r - 11)[1]}`} stroke="currentColor" strokeWidth="3" fill="none" />
        <line x1={pt(0, r - 11)[0]} y1={pt(0, r - 11)[1]} x2={pt(0, r + 11)[0]} y2={pt(0, r + 11)[1]} stroke="currentColor" strokeWidth="3" />
        <line x1={pt(3, r - 11)[0]} y1={pt(3, r - 11)[1]} x2={pt(3, r + 11)[0]} y2={pt(3, r + 11)[1]} stroke="currentColor" strokeWidth="3" />
        {ticks.map((t) => {
          const [x1, y1] = pt(t, r + 13)
          const [x2, y2] = pt(t, r + 19)
          const [lx, ly] = pt(t, r + 28)
          return (
            <g key={t}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth="2" />
              <text x={lx} y={ly + 3} textAnchor="middle" fontSize="9" fontWeight="700" fill="currentColor">
                {t.toFixed(t === 0 || t === 3 ? 0 : 1)}
              </text>
            </g>
          )
        })}
        {/* needle */}
        <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="currentColor" strokeWidth="5" strokeLinecap="square" />
        <rect x={cx - 7} y={cy - 7} width="14" height="14" fill="currentColor" />
        <text x={cx} y={cy - 22} textAnchor="middle" fontSize="26" fontWeight="900" fontFamily="Archivo Black, sans-serif" fill="currentColor">
          {value.toFixed(2)}
        </text>
      </svg>
      <div className="-mt-1 rounded-sm border-2 border-black px-2 py-0.5 text-xs font-bold uppercase" style={{ backgroundColor: tone.color, color: value < 1.05 ? "#fff" : "#000" }}>
        {tone.label} · liquidation at &lt; 1.00
      </div>
    </div>
  )
}
