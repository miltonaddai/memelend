import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "placeholder:text-muted-foreground h-11 w-full min-w-0 rounded-md border-[3px] border-black bg-white px-3 py-1 text-base font-semibold transition-colors outline-none disabled:pointer-events-none disabled:opacity-50",
        "focus-visible:bg-yellow/20 focus-visible:shadow-[3px_3px_0_0_var(--shadow)]",
        className
      )}
      {...props}
    />
  )
}

export { Input }
