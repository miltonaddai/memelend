export interface Position {
  id: string
  collateralSymbol: string
  collateralChain: "Robinhood" | "Solana" | "Base"
  collateralAmount: number
  collateralUsd: number
  borrowedUsdc: number
  ltv: number
  liquidationThreshold: number
  liquidationPrice: number
  currentPrice: number
  healthFactor: number
  apr: number
  openedAt: string
}

export const positions: Position[] = [
  { id: "POS-1042", collateralSymbol: "WIF", collateralChain: "Solana", collateralAmount: 42_000, collateralUsd: 77_364, borrowedUsdc: 12_500, ltv: 16.2, liquidationThreshold: 35, liquidationPrice: 0.8503, currentPrice: 1.842, healthFactor: 2.17, apr: 8.7, openedAt: "2026-11-02" },
  { id: "POS-1077", collateralSymbol: "BONK", collateralChain: "Solana", collateralAmount: 1_850_000_000, collateralUsd: 44_733, borrowedUsdc: 8_900, ltv: 19.9, liquidationThreshold: 35, liquidationPrice: 0.00001374, currentPrice: 0.00002418, healthFactor: 1.76, apr: 9.4, openedAt: "2026-11-14" },
  { id: "POS-1103", collateralSymbol: "DEGEN", collateralChain: "Base", collateralAmount: 3_200_000, collateralUsd: 19_584, borrowedUsdc: 5_100, ltv: 26.0, liquidationThreshold: 30, liquidationPrice: 0.00531, currentPrice: 0.00612, healthFactor: 1.15, apr: 12.6, openedAt: "2026-11-28" },
  { id: "POS-1118", collateralSymbol: "HOODCAT", collateralChain: "Robinhood", collateralAmount: 110_000, collateralUsd: 9_581, borrowedUsdc: 900, ltv: 9.4, liquidationThreshold: 25, liquidationPrice: 0.03273, currentPrice: 0.0871, healthFactor: 2.66, apr: 16.2, openedAt: "2026-12-04" },
  { id: "POS-1126", collateralSymbol: "POPCAT", collateralChain: "Solana", collateralAmount: 18_500, collateralUsd: 7_252, borrowedUsdc: 2_150, ltv: 29.6, liquidationThreshold: 30, liquidationPrice: 0.38739, currentPrice: 0.392, healthFactor: 1.01, apr: 13.8, openedAt: "2026-12-08" },
]

export interface Activity {
  time: string
  type: "Deposit" | "Borrow" | "Repay" | "Withdraw" | "Lend" | "Bridge"
  asset: string
  amount: string
  usd: number
  tx: string
}

export const activity: Activity[] = [
  { time: "2 min ago", type: "Borrow", asset: "USDC", amount: "1,200", usd: 1200, tx: "0x9af1…c3e2" },
  { time: "1 hr ago", type: "Deposit", asset: "HOODCAT", amount: "25,000", usd: 2177.5, tx: "0x41bd…77a0" },
  { time: "6 hr ago", type: "Bridge", asset: "WIF (Solana → RH)", amount: "4,000", usd: 7368, tx: "5Kx…9pQm" },
  { time: "1 day ago", type: "Repay", asset: "USDC", amount: "800", usd: 800, tx: "0x77c0…12fe" },
  { time: "2 days ago", type: "Lend", asset: "USDC → Prime pool", amount: "15,000", usd: 15000, tx: "0x0e3a…b841" },
  { time: "3 days ago", type: "Withdraw", asset: "BONK", amount: "120,000,000", usd: 2901.6, tx: "3Zt…kL2a" },
]
