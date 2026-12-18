export type Chain = "Robinhood" | "Solana" | "Base"
export type RiskTier = "Blue-chip meme" | "Established" | "New" | "Not eligible"

export interface Market {
  symbol: string
  name: string
  chain: Chain
  price: number
  change24h: number
  liquidityUsd: number
  /** % of supply held by top 10 wallets */
  top10HoldersPct: number
  /** 7-day annualised volatility, % */
  volatility7d: number
  /** risk engine score 0-100, higher = safer */
  riskScore: number
  /** max loan-to-value, % ; 0 = not eligible */
  ltv: number
  liquidationThreshold: number
  tier: RiskTier
  totalDepositedUsd: number
  totalBorrowedUsd: number
  borrowApr: number
  supplyApy: number
  depositCapUsd: number
  oracleAgeMs: number
  color: string
}

/** Risk engine: LTV is a function of liquidity depth, holder concentration and 7d volatility. */
export function deriveLtv(m: Pick<Market, "liquidityUsd" | "riskScore">): number {
  if (m.liquidityUsd < 1_000_000) return 0
  if (m.riskScore >= 75) return 25
  if (m.riskScore >= 60) return 20
  if (m.riskScore >= 45) return 15
  return 10
}

export const markets: Market[] = [
  { symbol: "BONK", name: "Bonk", chain: "Solana", price: 0.00002418, change24h: 4.2, liquidityUsd: 84_300_000, top10HoldersPct: 21.4, volatility7d: 78, riskScore: 82, ltv: 25, liquidationThreshold: 35, tier: "Blue-chip meme", totalDepositedUsd: 61_420_000, totalBorrowedUsd: 12_880_000, borrowApr: 9.4, supplyApy: 3.1, depositCapUsd: 80_000_000, oracleAgeMs: 1_200, color: "#F97316" },
  { symbol: "WIF", name: "dogwifhat", chain: "Solana", price: 1.842, change24h: -2.6, liquidityUsd: 112_700_000, top10HoldersPct: 18.9, volatility7d: 71, riskScore: 85, ltv: 25, liquidationThreshold: 35, tier: "Blue-chip meme", totalDepositedUsd: 58_910_000, totalBorrowedUsd: 13_450_000, borrowApr: 8.7, supplyApy: 2.9, depositCapUsd: 80_000_000, oracleAgeMs: 800, color: "#FACC15" },
  { symbol: "DEGEN", name: "Degen", chain: "Base", price: 0.00612, change24h: 9.8, liquidityUsd: 38_600_000, top10HoldersPct: 27.3, volatility7d: 96, riskScore: 71, ltv: 20, liquidationThreshold: 30, tier: "Established", totalDepositedUsd: 22_140_000, totalBorrowedUsd: 3_910_000, borrowApr: 12.6, supplyApy: 4.4, depositCapUsd: 30_000_000, oracleAgeMs: 1_600, color: "#84CC16" },
  { symbol: "BRETT", name: "Brett", chain: "Base", price: 0.0418, change24h: 1.1, liquidityUsd: 41_200_000, top10HoldersPct: 24.6, volatility7d: 88, riskScore: 74, ltv: 20, liquidationThreshold: 30, tier: "Established", totalDepositedUsd: 19_870_000, totalBorrowedUsd: 3_420_000, borrowApr: 11.9, supplyApy: 4.0, depositCapUsd: 30_000_000, oracleAgeMs: 1_900, color: "#3B82F6" },
  { symbol: "POPCAT", name: "Popcat", chain: "Solana", price: 0.392, change24h: -6.4, liquidityUsd: 29_400_000, top10HoldersPct: 31.2, volatility7d: 104, riskScore: 64, ltv: 20, liquidationThreshold: 30, tier: "Established", totalDepositedUsd: 14_260_000, totalBorrowedUsd: 2_380_000, borrowApr: 13.8, supplyApy: 4.6, depositCapUsd: 20_000_000, oracleAgeMs: 600, color: "#FACC15" },
  { symbol: "HOODCAT", name: "Hood Cat", chain: "Robinhood", price: 0.0871, change24h: 18.3, liquidityUsd: 12_800_000, top10HoldersPct: 33.8, volatility7d: 121, riskScore: 58, ltv: 15, liquidationThreshold: 25, tier: "Established", totalDepositedUsd: 9_640_000, totalBorrowedUsd: 1_210_000, borrowApr: 16.2, supplyApy: 5.2, depositCapUsd: 15_000_000, oracleAgeMs: 1_100, color: "#84CC16" },
  { symbol: "MYRO", name: "Myro", chain: "Solana", price: 0.0712, change24h: -1.9, liquidityUsd: 9_100_000, top10HoldersPct: 29.5, volatility7d: 112, riskScore: 61, ltv: 20, liquidationThreshold: 30, tier: "Established", totalDepositedUsd: 5_320_000, totalBorrowedUsd: 810_000, borrowApr: 14.1, supplyApy: 4.8, depositCapUsd: 8_000_000, oracleAgeMs: 1_400, color: "#F97316" },
  { symbol: "PONKE", name: "Ponke", chain: "Solana", price: 0.1284, change24h: 3.4, liquidityUsd: 7_600_000, top10HoldersPct: 36.1, volatility7d: 118, riskScore: 55, ltv: 15, liquidationThreshold: 25, tier: "Established", totalDepositedUsd: 4_110_000, totalBorrowedUsd: 520_000, borrowApr: 15.7, supplyApy: 5.0, depositCapUsd: 6_000_000, oracleAgeMs: 900, color: "#EF4444" },
  { symbol: "TOSHI", name: "Toshi", chain: "Base", price: 0.000412, change24h: 7.2, liquidityUsd: 6_900_000, top10HoldersPct: 34.7, volatility7d: 126, riskScore: 52, ltv: 15, liquidationThreshold: 25, tier: "Established", totalDepositedUsd: 3_780_000, totalBorrowedUsd: 470_000, borrowApr: 16.8, supplyApy: 5.3, depositCapUsd: 5_000_000, oracleAgeMs: 1_700, color: "#3B82F6" },
  { symbol: "GIGA", name: "Gigachad", chain: "Solana", price: 0.00984, change24h: -9.1, liquidityUsd: 4_300_000, top10HoldersPct: 39.4, volatility7d: 142, riskScore: 47, ltv: 15, liquidationThreshold: 25, tier: "Established", totalDepositedUsd: 2_410_000, totalBorrowedUsd: 290_000, borrowApr: 18.4, supplyApy: 5.8, depositCapUsd: 4_000_000, oracleAgeMs: 1_300, color: "#FACC15" },
  { symbol: "ROBINU", name: "Robinu", chain: "Robinhood", price: 0.00316, change24h: 42.6, liquidityUsd: 2_700_000, top10HoldersPct: 44.2, volatility7d: 188, riskScore: 39, ltv: 10, liquidationThreshold: 18, tier: "New", totalDepositedUsd: 1_260_000, totalBorrowedUsd: 98_000, borrowApr: 24.9, supplyApy: 7.1, depositCapUsd: 2_000_000, oracleAgeMs: 400, color: "#84CC16" },
  { symbol: "MEW", name: "cat in a dogs world", chain: "Solana", price: 0.00291, change24h: 5.5, liquidityUsd: 8_400_000, top10HoldersPct: 32.6, volatility7d: 109, riskScore: 59, ltv: 15, liquidationThreshold: 25, tier: "Established", totalDepositedUsd: 3_950_000, totalBorrowedUsd: 505_000, borrowApr: 15.2, supplyApy: 4.9, depositCapUsd: 6_000_000, oracleAgeMs: 1_000, color: "#F97316" },
  { symbol: "MOCHI", name: "Mochi", chain: "Base", price: 0.0000871, change24h: 26.4, liquidityUsd: 1_900_000, top10HoldersPct: 46.8, volatility7d: 201, riskScore: 36, ltv: 10, liquidationThreshold: 18, tier: "New", totalDepositedUsd: 840_000, totalBorrowedUsd: 61_000, borrowApr: 27.3, supplyApy: 7.6, depositCapUsd: 1_500_000, oracleAgeMs: 1_800, color: "#FACC15" },
  { symbol: "FARTCOIN", name: "Fartcoin", chain: "Solana", price: 0.684, change24h: -4.3, liquidityUsd: 52_100_000, top10HoldersPct: 26.8, volatility7d: 134, riskScore: 66, ltv: 20, liquidationThreshold: 30, tier: "Established", totalDepositedUsd: 17_330_000, totalBorrowedUsd: 2_940_000, borrowApr: 14.6, supplyApy: 4.7, depositCapUsd: 25_000_000, oracleAgeMs: 700, color: "#84CC16" },
  { symbol: "PEPE", name: "Pepe", chain: "Base", price: 0.00001182, change24h: 2.1, liquidityUsd: 96_500_000, top10HoldersPct: 39.1, volatility7d: 74, riskScore: 77, ltv: 25, liquidationThreshold: 35, tier: "Blue-chip meme", totalDepositedUsd: 28_640_000, totalBorrowedUsd: 6_120_000, borrowApr: 9.9, supplyApy: 3.3, depositCapUsd: 40_000_000, oracleAgeMs: 1_500, color: "#84CC16" },
  { symbol: "CASHDOG", name: "Cash Dog", chain: "Robinhood", price: 0.000174, change24h: -12.7, liquidityUsd: 1_250_000, top10HoldersPct: 51.3, volatility7d: 224, riskScore: 31, ltv: 10, liquidationThreshold: 18, tier: "New", totalDepositedUsd: 410_000, totalBorrowedUsd: 22_000, borrowApr: 31.5, supplyApy: 8.2, depositCapUsd: 800_000, oracleAgeMs: 2_000, color: "#F97316" },
  { symbol: "SLERF", name: "Slerf", chain: "Solana", price: 0.0412, change24h: -3.8, liquidityUsd: 3_100_000, top10HoldersPct: 41.7, volatility7d: 151, riskScore: 44, ltv: 10, liquidationThreshold: 18, tier: "New", totalDepositedUsd: 1_080_000, totalBorrowedUsd: 74_000, borrowApr: 22.8, supplyApy: 6.4, depositCapUsd: 1_500_000, oracleAgeMs: 1_200, color: "#EF4444" },
  { symbol: "RUGLET", name: "Ruglet", chain: "Solana", price: 0.00000412, change24h: -38.2, liquidityUsd: 420_000, top10HoldersPct: 68.9, volatility7d: 312, riskScore: 12, ltv: 0, liquidationThreshold: 0, tier: "Not eligible", totalDepositedUsd: 0, totalBorrowedUsd: 0, borrowApr: 0, supplyApy: 0, depositCapUsd: 0, oracleAgeMs: 1_600, color: "#52524a" },
  { symbol: "BASEFROG", name: "Base Frog", chain: "Base", price: 0.0000261, change24h: 14.9, liquidityUsd: 760_000, top10HoldersPct: 57.4, volatility7d: 268, riskScore: 19, ltv: 0, liquidationThreshold: 0, tier: "Not eligible", totalDepositedUsd: 0, totalBorrowedUsd: 0, borrowApr: 0, supplyApy: 0, depositCapUsd: 0, oracleAgeMs: 1_900, color: "#52524a" },
  { symbol: "HOODINU", name: "Hood Inu", chain: "Robinhood", price: 0.0000093, change24h: 63.1, liquidityUsd: 910_000, top10HoldersPct: 54.2, volatility7d: 289, riskScore: 22, ltv: 0, liquidationThreshold: 0, tier: "Not eligible", totalDepositedUsd: 0, totalBorrowedUsd: 0, borrowApr: 0, supplyApy: 0, depositCapUsd: 0, oracleAgeMs: 900, color: "#52524a" },
]

export const chainBadge: Record<Chain, string> = {
  Robinhood: "lime",
  Solana: "orange",
  Base: "default",
}
