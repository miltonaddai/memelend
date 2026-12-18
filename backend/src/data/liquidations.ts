export interface Liquidation {
  id: string
  time: string
  position: string
  borrower: string
  collateral: string
  chain: "Robinhood" | "Solana" | "Base"
  collateralSeizedUsd: number
  debtRepaidUsdc: number
  healthBefore: number
  bonusPct: number
  liquidator: string
  route: string
  status: "Swept" | "Settling" | "Queued"
}

export const liquidations: Liquidation[] = [
  { id: "LIQ-88231", time: "00:00:04", position: "POS-0981", borrower: "0x7c2a…91fe", collateral: "POPCAT", chain: "Solana", collateralSeizedUsd: 18_420, debtRepaidUsdc: 16_900, healthBefore: 0.97, bonusPct: 9, liquidator: "bot-sweep-04", route: "Jupiter agg.", status: "Settling" },
  { id: "LIQ-88230", time: "00:00:11", position: "POS-1044", borrower: "0x19bd…44a1", collateral: "ROBINU", chain: "Robinhood", collateralSeizedUsd: 4_210, debtRepaidUsdc: 3_780, healthBefore: 0.94, bonusPct: 11, liquidator: "bot-sweep-11", route: "RH DEX agg.", status: "Swept" },
  { id: "LIQ-88229", time: "00:00:19", position: "POS-0772", borrower: "0xa04e…c712", collateral: "DEGEN", chain: "Base", collateralSeizedUsd: 9_860, debtRepaidUsdc: 9_040, healthBefore: 0.99, bonusPct: 9, liquidator: "bot-sweep-02", route: "Aerodrome agg.", status: "Swept" },
  { id: "LIQ-88228", time: "00:01:02", position: "POS-1201", borrower: "0x33f1…0b9d", collateral: "WIF", chain: "Solana", collateralSeizedUsd: 61_300, debtRepaidUsdc: 57_800, healthBefore: 0.98, bonusPct: 6, liquidator: "bot-sweep-07", route: "Jupiter agg.", status: "Swept" },
  { id: "LIQ-88227", time: "00:01:44", position: "POS-0665", borrower: "0xee82…7d30", collateral: "MOCHI", chain: "Base", collateralSeizedUsd: 2_140, debtRepaidUsdc: 1_890, healthBefore: 0.91, bonusPct: 13, liquidator: "bot-sweep-09", route: "Aerodrome agg.", status: "Swept" },
  { id: "LIQ-88226", time: "00:02:30", position: "POS-1310", borrower: "0x5b19…e2c4", collateral: "BONK", chain: "Solana", collateralSeizedUsd: 33_700, debtRepaidUsdc: 31_600, healthBefore: 0.99, bonusPct: 6, liquidator: "bot-sweep-01", route: "Jupiter agg.", status: "Swept" },
  { id: "LIQ-88225", time: "00:03:12", position: "POS-0518", borrower: "0xc7a3…5510", collateral: "GIGA", chain: "Solana", collateralSeizedUsd: 6_480, debtRepaidUsdc: 5_910, healthBefore: 0.96, bonusPct: 10, liquidator: "bot-sweep-05", route: "Jupiter agg.", status: "Swept" },
  { id: "LIQ-88224", time: "00:04:05", position: "POS-1122", borrower: "0x2d90…aa37", collateral: "HOODCAT", chain: "Robinhood", collateralSeizedUsd: 3_920, debtRepaidUsdc: 3_540, healthBefore: 0.98, bonusPct: 11, liquidator: "bot-sweep-12", route: "RH DEX agg.", status: "Swept" },
  { id: "LIQ-88223", time: "00:05:41", position: "POS-0409", borrower: "0x8f61…3e08", collateral: "CASHDOG", chain: "Robinhood", collateralSeizedUsd: 1_180, debtRepaidUsdc: 1_020, healthBefore: 0.88, bonusPct: 15, liquidator: "bot-sweep-03", route: "RH DEX agg.", status: "Swept" },
  { id: "LIQ-88222", time: "00:06:58", position: "POS-1290", borrower: "0x6a4c…d1b2", collateral: "BRETT", chain: "Base", collateralSeizedUsd: 12_350, debtRepaidUsdc: 11_420, healthBefore: 0.99, bonusPct: 8, liquidator: "bot-sweep-08", route: "Aerodrome agg.", status: "Swept" },
  { id: "LIQ-88221", time: "00:08:10", position: "POS-0833", borrower: "0x0b77…94ef", collateral: "FARTCOIN", chain: "Solana", collateralSeizedUsd: 22_900, debtRepaidUsdc: 21_100, healthBefore: 0.97, bonusPct: 8, liquidator: "bot-sweep-06", route: "Jupiter agg.", status: "Swept" },
  { id: "LIQ-88220", time: "00:09:33", position: "POS-0712", borrower: "0xd318…6c5a", collateral: "TOSHI", chain: "Base", collateralSeizedUsd: 5_040, debtRepaidUsdc: 4_560, healthBefore: 0.95, bonusPct: 10, liquidator: "bot-sweep-10", route: "Aerodrome agg.", status: "Swept" },
]

export interface AtRisk {
  position: string
  borrower: string
  collateral: string
  chain: "Robinhood" | "Solana" | "Base"
  collateralUsd: number
  debtUsdc: number
  health: number
  dropToLiquidationPct: number
}

export const atRisk: AtRisk[] = [
  { position: "POS-1126", borrower: "you", collateral: "POPCAT", chain: "Solana", collateralUsd: 7_252, debtUsdc: 2_150, health: 1.01, dropToLiquidationPct: 1.2 },
  { position: "POS-1344", borrower: "0x91ac…2f70", collateral: "ROBINU", chain: "Robinhood", collateralUsd: 12_880, debtUsdc: 2_180, health: 1.06, dropToLiquidationPct: 5.7 },
  { position: "POS-1103", borrower: "you", collateral: "DEGEN", chain: "Base", collateralUsd: 19_584, debtUsdc: 5_100, health: 1.15, dropToLiquidationPct: 13.2 },
  { position: "POS-1288", borrower: "0x44e1…b903", collateral: "MOCHI", chain: "Base", collateralUsd: 3_410, debtUsdc: 520, health: 1.18, dropToLiquidationPct: 15.3 },
  { position: "POS-1019", borrower: "0xfa20…71c8", collateral: "GIGA", chain: "Solana", collateralUsd: 8_760, debtUsdc: 1_760, health: 1.24, dropToLiquidationPct: 19.4 },
  { position: "POS-0955", borrower: "0x37bd…0a15", collateral: "PONKE", chain: "Solana", collateralUsd: 5_120, debtUsdc: 1_010, health: 1.27, dropToLiquidationPct: 21.3 },
]

export const liquidationBots = [
  { id: "bot-sweep-01", chain: "Solana", liquidations24h: 412, volumeUsd: 1_840_000, avgLatencyMs: 380 },
  { id: "bot-sweep-04", chain: "Solana", liquidations24h: 366, volumeUsd: 1_520_000, avgLatencyMs: 410 },
  { id: "bot-sweep-08", chain: "Base", liquidations24h: 241, volumeUsd: 910_000, avgLatencyMs: 1_850 },
  { id: "bot-sweep-11", chain: "Robinhood", liquidations24h: 188, volumeUsd: 640_000, avgLatencyMs: 260 },
  { id: "bot-sweep-12", chain: "Robinhood", liquidations24h: 173, volumeUsd: 590_000, avgLatencyMs: 240 },
]
