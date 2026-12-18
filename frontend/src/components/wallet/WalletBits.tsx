import { useEffect, useState } from "react"
import { Check, Copy } from "lucide-react"

import { cn } from "@/lib/utils"
import type { ChainId, WalletAdapter } from "@/lib/wallet/types"
import { CHAINS } from "@/lib/wallet/chains"
import { formatUnits } from "@/lib/wallet/encoding"
import { useWallet } from "@/lib/wallet/WalletContext"

export function WalletIcon({ wallet, className }: { wallet: Pick<WalletAdapter, "name" | "icon">; className?: string }) {
  return wallet.icon ? (
    <img src={wallet.icon} alt="" className={cn("size-7 shrink-0 rounded-sm border-2 border-black bg-white object-contain", className)} />
  ) : (
    <div className={cn("flex size-7 shrink-0 items-center justify-center rounded-sm border-2 border-black bg-secondary font-display text-xs", className)}>
      {wallet.name[0]}
    </div>
  )
}

export const chainDot: Record<ChainId, string> = { robinhood: "bg-lime", solana: "bg-orange", base: "bg-yellow" }

export function CopyButton({ value, className }: { value: string; className?: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className={cn("inline-flex size-6 items-center justify-center rounded-sm border-2 border-black bg-white hover:bg-yellow", className)}
      aria-label="Copy"
      onClick={() => {
        navigator.clipboard?.writeText(value)
        setDone(true)
        setTimeout(() => setDone(false), 1200)
      }}
    >
      {done ? <Check className="size-3.5" strokeWidth={3} /> : <Copy className="size-3.5" strokeWidth={3} />}
    </button>
  )
}

/** Native balance of the wallet connected on `chain`. */
export function useNativeBalance(chain: ChainId) {
  const { connections, getBalance } = useWallet()
  const conn = connections[chain]
  const [state, setState] = useState<{ value?: string; error?: string; loading: boolean }>({ loading: false })
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    if (!conn) return setState({ loading: false })
    let alive = true
    setState({ loading: true })
    getBalance(chain)
      .then((v) => alive && setState({ loading: false, value: `${formatUnits(v, CHAINS[chain].nativeCurrency.decimals)} ${CHAINS[chain].nativeCurrency.symbol}` }))
      .catch((e) => alive && setState({ loading: false, error: (e as Error).message }))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chain, conn?.address, conn?.walletId, nonce])

  return { ...state, refresh: () => setNonce((n) => n + 1) }
}
