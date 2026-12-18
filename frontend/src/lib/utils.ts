import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function usd(n: number, digits = 2) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: digits, minimumFractionDigits: digits })
}

export function compact(n: number, prefix = "") {
  const abs = Math.abs(n)
  if (abs >= 1e9) return `${prefix}${(n / 1e9).toFixed(2)}B`
  if (abs >= 1e6) return `${prefix}${(n / 1e6).toFixed(2)}M`
  if (abs >= 1e3) return `${prefix}${(n / 1e3).toFixed(1)}K`
  return `${prefix}${n.toFixed(2)}`
}

export function price(n: number) {
  if (n >= 1000) return usd(n, 2)
  if (n >= 1) return usd(n, 3)
  if (n >= 0.01) return "$" + n.toFixed(4)
  return "$" + n.toFixed(8)
}
