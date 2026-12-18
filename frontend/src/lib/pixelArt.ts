/**
 * Original 12×12 pixel characters used as token logos.
 * Each sprite is 12 rows of 12 chars: "." is transparent, "k" is ink, "w" is white,
 * any other letter is looked up in the sprite's palette.
 */
export interface Sprite {
  name: string
  palette: Record<string, string>
  rows: string[]
}

export const INK = "#1c1a17"
const WHITE = "#ffffff"

export const sprites: Record<string, Sprite> = {
  BONK: {
    name: "Shiba pup",
    palette: { o: "#e8a04a", c: "#fdf1d8" },
    rows: [
      ".kk......kk.",
      "kook....kook",
      "koookkkkoook",
      "kooooooooook",
      "kookooookook",
      "kooooooooook",
      "koocckkccook",
      ".koccccccok.",
      ".kocckkccok.",
      "..kcccccck..",
      "...kkkkkk...",
      "............",
    ],
  },
  WIF: {
    name: "Top-hat pup",
    palette: { o: "#d9a066", c: "#fdf1d8", r: "#dc2626" },
    rows: [
      "...kkkkkk...",
      "...kkkkkk...",
      "...krrrrk...",
      ".kkkkkkkkkk.",
      ".kooooooook.",
      "kookooookook",
      "kooooooooook",
      "koooccccoook",
      ".koockkcook.",
      "..koccccok..",
      "...kkkkkk...",
      "............",
    ],
  },
  DEGEN: {
    name: "Lucky die",
    palette: { p: "#f9a8d4" },
    rows: [
      "............",
      ".kkkkkkkkkk.",
      ".kwwwwwwwwk.",
      ".kwkwwwwkwk.",
      ".kwkwwwwkwk.",
      ".kwwwwwwwwk.",
      ".kpwwwwwwpk.",
      ".kwkwwwwkwk.",
      ".kwwkkkkwwk.",
      ".kwwwwwwwwk.",
      ".kkkkkkkkkk.",
      "............",
    ],
  },
  BRETT: {
    name: "Bolt bot",
    palette: { s: "#d4d4d8", a: "#22d3ee" },
    rows: [
      ".....aa.....",
      ".....kk.....",
      ".kkkkkkkkkk.",
      ".kssssssssk.",
      ".ksaassaask.",
      ".ksaassaask.",
      ".kssssssssk.",
      "kkswkwkwkskk",
      ".kssssssssk.",
      ".kkkkkkkkkk.",
      "...k....k...",
      "............",
    ],
  },
  POPCAT: {
    name: "Shouty cat",
    palette: { g: "#f4f1ea", p: "#f9a8d4", r: "#7f1d1d" },
    rows: [
      ".k........k.",
      ".kk......kk.",
      ".kgk....kgk.",
      ".kggkkkkggk.",
      "kggggggggggk",
      "kgkkggggkkgk",
      "kggggggggggk",
      "kgggkkkkgggk",
      "kpgkrrrrkgpk",
      ".kggkkkkggk.",
      "..kkkkkkkk..",
      "............",
    ],
  },
  HOODCAT: {
    name: "Hoodie cat",
    palette: { h: "#3f3f46", o: "#f59e0b" },
    rows: [
      "..kk....kk..",
      ".khhk..khhk.",
      ".khhhkkhhhk.",
      "khhhhhhhhhhk",
      "khhoooooohhk",
      "khokooookohk",
      "khoooooooohk",
      "khoookkooohk",
      "khhoooooohhk",
      "khhhhhhhhhhk",
      "khhhwhhwhhhk",
      "kkkkkkkkkkkk",
    ],
  },
  MYRO: {
    name: "Fox",
    palette: { f: "#c2410c" },
    rows: [
      "............",
      "k..........k",
      "kk........kk",
      "kfk......kfk",
      "kffkkkkkkffk",
      "kffffffffffk",
      ".kfkffffkfk.",
      ".kffffffffk.",
      "..kwwffwwk..",
      "...kwwwwk...",
      "....kkkk....",
      "............",
    ],
  },
  PONKE: {
    name: "Monkey",
    palette: { m: "#8b5a2b", t: "#e9bf8f" },
    rows: [
      "...kkkkkk...",
      "..kmmmmmmk..",
      ".kkmmmmmmkk.",
      "kttkmmmmkttk",
      "kttmttttmttk",
      ".kmtkttktmk.",
      ".kmttttttmk.",
      ".kmttkkttmk.",
      ".kmttttttmk.",
      "..kmtkktmk..",
      "...kkkkkk...",
      "............",
    ],
  },
  TOSHI: {
    name: "Penguin",
    palette: { n: "#27303f", y: "#f59e0b" },
    rows: [
      "....kkkk....",
      "...knnnnk...",
      "..knnnnnnk..",
      "..knwnnwnk..",
      "..knnyynnk..",
      ".knnwwwwnnk.",
      ".knwwwwwwnk.",
      "knnwwwwwwnnk",
      "knnwwwwwwnnk",
      ".knwwwwwwnk.",
      "..kyykkyyk..",
      "............",
    ],
  },
  GIGA: {
    name: "Shades chad",
    palette: { d: "#3b2a1a", s: "#f1c27d" },
    rows: [
      "..kkkkkkkk..",
      ".kddddddddk.",
      ".kddddddddk.",
      ".kssssssssk.",
      ".kkkkkkkkkk.",
      ".kkwkkkkwkk.",
      ".kssssssssk.",
      ".ksssksssk..",
      "kssssssssssk",
      "kssskkkksssk",
      ".kssssssssk.",
      "..kkkkkkkk..",
    ],
  },
  ROBINU: {
    name: "Robin",
    palette: { b: "#7c4a2d", r: "#dc2626", y: "#f59e0b" },
    rows: [
      "....kkkk....",
      "...kbbbbk...",
      "..kbbbbbbk..",
      "..kbwkbbbk..",
      "..kbbbbbbkyk",
      ".kbrrrbbbk..",
      ".kbrrrrbbbk.",
      ".kbrrrrbbbbk",
      "..kbrrbbbbk.",
      "...kkkkkkk..",
      "....y..y....",
      "...yy..yy...",
    ],
  },
  MEW: {
    name: "Kitten",
    palette: { g: "#9ca3af", p: "#f9a8d4" },
    rows: [
      "............",
      ".k........k.",
      ".kk......kk.",
      ".kpk....kpk.",
      ".kggkkkkggk.",
      "kggggggggggk",
      "kgwkggggwkgk",
      "kggggppggggk",
      "kgggkggkgggk",
      ".kgggkkgggk.",
      "..kkkkkkkk..",
      "............",
    ],
  },
  MOCHI: {
    name: "Mochi blob",
    palette: { p: "#f9a8d4" },
    rows: [
      "............",
      "............",
      "....kkkk....",
      "..kkwwwwkk..",
      ".kwwwwwwwwk.",
      ".kwkwwwwkwk.",
      "kwwkwwwwkwwk",
      "kwppwkkwppwk",
      "kwwwwwwwwwwk",
      ".kwwwwwwwwk.",
      "..kkkkkkkk..",
      "............",
    ],
  },
  FARTCOIN: {
    name: "Gas cloud",
    palette: { c: "#f5f0dc", g: "#3f6212" },
    rows: [
      "..g...g.....",
      "...g...g....",
      "...kkk.kkk..",
      "..kccckccck.",
      ".kccccccccck",
      "kcckcccckcck",
      "kcccccccccck",
      "kcccckkcccck",
      ".kccccccccck",
      "..kkkkkkkkk.",
      "............",
      "............",
    ],
  },
  PEPE: {
    name: "Pond frog",
    palette: { f: "#3f7d20" },
    rows: [
      "............",
      ".kkk....kkk.",
      "kwwwk..kwwwk",
      "kwkwkkkkwkwk",
      "kffffffffffk",
      "kffffffffffk",
      "kfkffffffkfk",
      "kffkkkkkkffk",
      ".kffffffffk.",
      "..kkkkkkkk..",
      "............",
      "............",
    ],
  },
  CASHDOG: {
    name: "Money bag",
    palette: { t: "#d6b07a", g: "#166534" },
    rows: [
      "...k....k...",
      "....kkkk....",
      "....kttk....",
      "...kkkkkk...",
      "..kttgtttk..",
      ".kttggggttk.",
      "ktttgttttttk",
      "ktttggggtttk",
      "kttttttgtttk",
      ".kttggggttk.",
      "..kkkgkkkk..",
      "............",
    ],
  },
  SLERF: {
    name: "Sloth",
    palette: { u: "#a8896c", l: "#f5e6d3", d: "#4a3426" },
    rows: [
      "............",
      "...kkkkkk...",
      "..kuuuuuuk..",
      ".kuulllluuk.",
      ".kudllllduk.",
      ".kdkllllkdk.",
      ".kullkklluk.",
      ".kulllllluk.",
      "..kulkkluk..",
      "...kuuuuk...",
      "....kkkk....",
      "............",
    ],
  },
  RUGLET: {
    name: "Ghost",
    palette: {},
    rows: [
      "............",
      "....kkkk....",
      "...kwwwwk...",
      "..kwwwwwwk..",
      ".kwwkwwkwwk.",
      ".kwwkwwkwwk.",
      ".kwwwwwwwwk.",
      ".kwwwkkwwwk.",
      ".kwwwwwwwwk.",
      ".kwwwwwwwwk.",
      ".kkwkkkkwkk.",
      "............",
    ],
  },
  BASEFROG: {
    name: "Space frog",
    palette: { a: "#a3e635" },
    rows: [
      "............",
      "...kkkkkk...",
      "..kaaaaaak..",
      ".kaaaaaaaak.",
      "kaaaaaaaaaak",
      "kakkkaakkkak",
      "kaakkaakkaak",
      ".kaaaaaaaak.",
      "..kaakkaak..",
      "...kaaaak...",
      "....kkkk....",
      "............",
    ],
  },
  HOODINU: {
    name: "Ninja",
    palette: { n: "#27272a", s: "#f1c27d", r: "#dc2626" },
    rows: [
      "...kkkkkk...",
      "..knnnnnnk..",
      ".knnnnnnnnk.",
      ".krrrrrrrrkr",
      ".knnnnnnnnkr",
      ".kssssssssk.",
      ".kskssssksk.",
      ".knnnnnnnnk.",
      ".knnnnnnnnk.",
      "..knnnnnnk..",
      "...kkkkkk...",
      "............",
    ],
  },
}

/** Generic smiling coin for symbols without their own character. */
export const fallbackSprite: Sprite = {
  name: "Coin",
  palette: { y: "#fde68a" },
  rows: [
    "............",
    "...kkkkkk...",
    "..kyyyyyyk..",
    ".kyyyyyyyyk.",
    ".kyykyykyyk.",
    ".kyykyykyyk.",
    ".kyyyyyyyyk.",
    ".kykyyyykyk.",
    ".kyykkkkyyk.",
    "..kyyyyyyk..",
    "...kkkkkk...",
    "............",
  ],
}

export function spriteFor(symbol: string): Sprite {
  return sprites[symbol.toUpperCase()] ?? fallbackSprite
}

export function colorOf(sprite: Sprite, ch: string): string | null {
  if (ch === ".") return null
  if (ch === "k") return INK
  if (ch === "w") return WHITE
  return sprite.palette[ch] ?? null
}

/** Horizontal runs of same-coloured pixels, so each sprite renders with few rects. */
export function spriteRuns(sprite: Sprite): { x: number; y: number; w: number; fill: string }[] {
  const runs: { x: number; y: number; w: number; fill: string }[] = []
  sprite.rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const fill = colorOf(sprite, row[x])
      let end = x + 1
      while (end < row.length && row[end] === row[x]) end++
      if (fill) runs.push({ x, y, w: end - x, fill })
      x = end
    }
  })
  return runs
}
