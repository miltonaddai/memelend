export type PoolTier = "Prime" | "Standard" | "Degen"

export interface Pool {
  id: string
  name: string
  tier: PoolTier
  asset: "USDC"
  collateralAccepted: string[]
  minCollateralRisk: number
  maxLtvOffered: number
  tvlUsd: number
  capUsd: number
  utilization: number
  supplyApy: number
  borrowApr: number
  apyHistory: number[]
  badDebtUsd: number
  lenders: number
}

export const pools: Pool[] = [
  { id: "prime-usdc", name: "Prime USDC", tier: "Prime", asset: "USDC", collateralAccepted: ["BONK", "WIF", "PEPE"], minCollateralRisk: 75, maxLtvOffered: 25, tvlUsd: 148_200_000, capUsd: 200_000_000, utilization: 71, supplyApy: 6.8, borrowApr: 9.2, apyHistory: [6.1, 6.4, 6.2, 6.6, 6.9, 6.7, 6.8, 7.0, 6.8, 6.6, 6.9, 6.8], badDebtUsd: 0, lenders: 38_420 },
  { id: "standard-usdc", name: "Standard USDC", tier: "Standard", asset: "USDC", collateralAccepted: ["DEGEN", "BRETT", "POPCAT", "FARTCOIN", "MYRO", "MEW"], minCollateralRisk: 50, maxLtvOffered: 20, tvlUsd: 82_600_000, capUsd: 120_000_000, utilization: 64, supplyApy: 11.4, borrowApr: 14.9, apyHistory: [10.2, 10.8, 11.1, 10.6, 11.4, 11.9, 12.2, 11.7, 11.3, 11.0, 11.5, 11.4], badDebtUsd: 0, lenders: 21_870 },
  { id: "degen-usdc", name: "Degen USDC", tier: "Degen", asset: "USDC", collateralAccepted: ["ROBINU", "MOCHI", "CASHDOG", "SLERF"], minCollateralRisk: 30, maxLtvOffered: 10, tvlUsd: 24_900_000, capUsd: 40_000_000, utilization: 48, supplyApy: 23.7, borrowApr: 28.4, apyHistory: [19.4, 21.2, 24.8, 26.1, 22.9, 21.6, 23.1, 25.4, 27.2, 24.6, 23.9, 23.7], badDebtUsd: 18_400, lenders: 9_140 },
  { id: "prime-usdc-base", name: "Prime USDC · Base bridged", tier: "Prime", asset: "USDC", collateralAccepted: ["BRETT", "DEGEN"], minCollateralRisk: 70, maxLtvOffered: 20, tvlUsd: 36_400_000, capUsd: 60_000_000, utilization: 58, supplyApy: 7.6, borrowApr: 11.8, apyHistory: [7.0, 7.2, 7.1, 7.4, 7.8, 7.6, 7.5, 7.7, 7.9, 7.6, 7.5, 7.6], badDebtUsd: 0, lenders: 6_310 },
]

export const myLending = [
  { pool: "Prime USDC", deposited: 15_000, earned: 142.37, apy: 6.8 },
  { pool: "Degen USDC", deposited: 4_500, earned: 188.92, apy: 23.7 },
]
