import { AlertTriangle, FlaskConical, Wallet } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { CHAIN_ORDER } from "@/lib/wallet/chains"
import { shortAddress } from "@/lib/wallet/encoding"
import { useWallet } from "@/lib/wallet/WalletContext"
import { chainDot } from "./WalletBits"

export function WalletButton() {
  const w = useWallet()
  const connected = CHAIN_ORDER.filter((c) => w.connections[c])
  const primary = connected[0] ? w.connections[connected[0]]! : undefined
  const anyWrong = connected.some((c) => w.isWrongNetwork(c))

  return (
    <div className="flex items-center gap-2">
      {w.testMode && (
        <button
          type="button"
          onClick={() => w.openConnect()}
          className="hidden items-center gap-1.5 rounded-sm border-[3px] border-black bg-orange px-2 py-1.5 text-[11px] font-bold uppercase shadow-[3px_3px_0_0_var(--shadow)] sm:flex"
        >
          <FlaskConical className="size-4" strokeWidth={3} /> Test mode
        </button>
      )}
      <Button
        variant={anyWrong ? "destructive" : "ink"}
        className="px-3 shadow-[3px_3px_0_0_var(--color-white)] sm:px-4"
        onClick={() => w.openConnect(anyWrong ? connected.find((c) => w.isWrongNetwork(c)) : connected[0])}
      >
        {anyWrong ? <AlertTriangle strokeWidth={3} /> : <Wallet strokeWidth={3} />}
        {primary ? (
          <>
            <span className="hidden -space-x-1 min-[400px]:flex">
              {connected.map((c) => (
                <span key={c} className={cn("size-3 rounded-full border-2 border-white", chainDot[c])} />
              ))}
            </span>
            {anyWrong ? (<><span className="hidden sm:inline">Wrong network</span><span className="sm:hidden">Wrong net</span></>) : shortAddress(primary.address)}
          </>
        ) : (
          <>
            <span className="hidden sm:inline">Connect wallet</span>
            <span className="sm:hidden">Connect</span>
          </>
        )}
      </Button>
    </div>
  )
}
