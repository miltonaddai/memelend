import { CircleDollarSign, Fuel } from "lucide-react"

import { cn, usd } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import type { ChainId } from "@/lib/wallet/types"
import { CHAINS } from "@/lib/wallet/chains"
import { DEFAULT_GAS, NATIVE_USD, USDC, type Funding } from "@/lib/wallet/ledger"

const USDC_PRESETS = [1_000, 10_000, 50_000, 250_000]
const GAS_PRESETS: Record<"evm" | "solana", number[]> = { evm: [0.05, 0.5, 2], solana: [1, 5, 25] }

export function fundingUsd(f: Funding) {
  return f.tokens[USDC] ?? 0
}

function Presets<T extends number>({ values, current, label, onPick }: { values: T[]; current: number; label(v: T): string; onPick(v: T): void }) {
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
      {values.map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => onPick(v)}
          className={cn("rounded-sm border-2 border-black px-1.5 text-[10px] font-bold", current === v ? "bg-yellow" : "bg-white hover:bg-yellow")}
        >
          {label(v)}
        </button>
      ))}
    </div>
  )
}

/**
 * Starting balance for a simulated wallet: gas money (ETH/SOL) + USDC.
 * Other tokens already in `value` (e.g. memecoins bought on Markets) are kept untouched.
 */
export function FundingForm({ chain, value, onChange, className }: { chain: ChainId; value: Funding; onChange(f: Funding): void; className?: string }) {
  const cfg = CHAINS[chain]
  const native = cfg.nativeCurrency.symbol
  const usdc = value.tokens[USDC] ?? 0
  const setUsdc = (v: number) => onChange({ ...value, tokens: { ...value.tokens, [USDC]: Math.max(0, v) } })

  return (
    <div className={cn("space-y-2 rounded-md border-[3px] border-black bg-white p-3", className)}>
      <div className="flex items-center justify-between gap-2">
        <div className="text-[10px] font-bold uppercase tracking-widest">Starting balance · {cfg.label}</div>
        <div className="text-[10px] font-semibold text-muted-foreground">Buy memecoins on Markets</div>
      </div>

      <div className="rounded-sm border-2 border-black bg-secondary p-2">
        <div className="flex items-center gap-2">
          <Fuel className="size-4 shrink-0" strokeWidth={3} />
          <span className="flex-1 text-xs font-bold uppercase">Gas money ({native})</span>
          <Input
            type="number"
            min={0}
            step="any"
            value={value.native}
            onChange={(e) => onChange({ ...value, native: Math.max(0, Number(e.target.value)) })}
            className="h-8 w-32 text-right text-sm"
            aria-label={`${native} gas balance`}
          />
        </div>
        <div className="flex items-center justify-between">
          <Presets values={GAS_PRESETS[cfg.family]} current={value.native} label={(g) => `${g} ${native}`} onPick={(g) => onChange({ ...value, native: g })} />
          <span className="mt-1.5 text-[10px] font-semibold text-muted-foreground">
            ≈ {usd(value.native * NATIVE_USD[chain], 0)} · default {DEFAULT_GAS[chain]}
          </span>
        </div>
      </div>

      <div className="rounded-sm border-2 border-black bg-secondary p-2">
        <div className="flex items-center gap-2">
          <CircleDollarSign className="size-4 shrink-0" strokeWidth={3} />
          <span className="flex-1 text-xs font-bold uppercase">USDC</span>
          <Input
            type="number"
            min={0}
            step="any"
            value={usdc}
            onChange={(e) => setUsdc(Number(e.target.value))}
            className="h-8 w-32 text-right text-sm"
            aria-label="USDC balance"
          />
        </div>
        <Presets values={USDC_PRESETS} current={usdc} label={(v) => `$${v / 1000}K`} onPick={setUsdc} />
      </div>
    </div>
  )
}
