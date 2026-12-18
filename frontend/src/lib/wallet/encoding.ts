const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"

export function base58Encode(bytes: Uint8Array): string {
  let zeros = 0
  while (zeros < bytes.length && bytes[zeros] === 0) zeros++
  const digits: number[] = []
  for (const byte of bytes) {
    let carry = byte
    for (let i = 0; i < digits.length; i++) {
      carry += digits[i] << 8
      digits[i] = carry % 58
      carry = (carry / 58) | 0
    }
    while (carry > 0) {
      digits.push(carry % 58)
      carry = (carry / 58) | 0
    }
  }
  return "1".repeat(zeros) + digits.reverse().map((d) => B58[d]).join("")
}

export function base58Decode(str: string): Uint8Array {
  let zeros = 0
  while (zeros < str.length && str[zeros] === "1") zeros++
  const bytes: number[] = []
  for (const ch of str) {
    let carry = B58.indexOf(ch)
    if (carry < 0) throw new Error(`Invalid base58 character "${ch}"`)
    for (let i = 0; i < bytes.length; i++) {
      carry += bytes[i] * 58
      bytes[i] = carry & 0xff
      carry >>= 8
    }
    while (carry > 0) {
      bytes.push(carry & 0xff)
      carry >>= 8
    }
  }
  const out = new Uint8Array(zeros + bytes.length)
  bytes.reverse().forEach((b, i) => (out[zeros + i] = b))
  return out
}

export function toHex(bytes: Uint8Array): string {
  return "0x" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
}

export function utf8ToHex(text: string): string {
  return toHex(new TextEncoder().encode(text))
}

export function formatUnits(value: bigint, decimals: number, maxFraction = 4): string {
  const neg = value < 0n
  const v = neg ? -value : value
  const base = 10n ** BigInt(decimals)
  const whole = v / base
  const frac = (v % base).toString().padStart(decimals, "0").slice(0, maxFraction).replace(/0+$/, "")
  return `${neg ? "-" : ""}${whole.toLocaleString()}${frac ? "." + frac : ""}`
}

export function shortAddress(address: string, chars = 4) {
  if (address.length <= chars * 2 + 3) return address
  const head = address.startsWith("0x") ? chars + 2 : chars
  return `${address.slice(0, head)}…${address.slice(-chars)}`
}

/** Small deterministic PRNG (for simulated wallets). */
export function seededBytes(seed: string, length: number): Uint8Array {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  const out = new Uint8Array(length)
  for (let i = 0; i < length; i++) {
    h ^= h << 13
    h ^= h >>> 17
    h ^= h << 5
    out[i] = h & 0xff
  }
  return out
}

/** JSON-RPC over fetch to a public node. */
export async function rpc<T>(url: string, method: string, params: unknown[]): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method, params }),
  })
  if (!res.ok) throw new Error(`RPC ${method} failed: HTTP ${res.status}`)
  const json = await res.json()
  if (json.error) throw new Error(json.error.message ?? `RPC ${method} error`)
  return json.result as T
}
