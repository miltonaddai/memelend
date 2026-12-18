import { describe, expect, it } from "vitest"
import { markets } from "@/data/markets"
import { colorOf, fallbackSprite, spriteFor, spriteRuns, sprites } from "./pixelArt"

describe("pixel token logos", () => {
  const all = [...Object.entries(sprites), ["fallback", fallbackSprite] as const]

  it.each(all)("%s is a 12×12 grid using only known colours", (_, s) => {
    expect(s.rows).toHaveLength(12)
    for (const row of s.rows) {
      expect(row).toHaveLength(12)
      for (const ch of row) if (ch !== ".") expect(colorOf(s, ch)).not.toBeNull()
    }
  })

  it("gives every market its own character", () => {
    const used = markets.map((m) => spriteFor(m.symbol))
    expect(used).not.toContain(fallbackSprite)
    expect(new Set(used.map((s) => s.rows.join("|"))).size).toBe(markets.length)
  })

  it("falls back to a coin for unknown symbols", () => {
    expect(spriteFor("NOPE")).toBe(fallbackSprite)
  })

  it("encodes rows as runs that cover every opaque pixel", () => {
    const s = sprites.BONK
    const covered = spriteRuns(s).reduce((n, r) => n + r.w, 0)
    const opaque = s.rows.join("").replace(/\./g, "").length
    expect(covered).toBe(opaque)
  })
})
