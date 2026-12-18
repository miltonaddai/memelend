export const protocolStats = {
  tvlUsd: 312_400_000,
  tvlTargetUsd: 500_000_000,
  borrowers: 684_210,
  borrowersTarget: 1_000_000,
  totalBorrowedUsd: 94_800_000,
  lenders: 75_740,
  markets: 17,
  chains: 3,
  liquidations24h: 1_842,
  liquidatedVolume24h: 6_420_000,
  badDebtUsd: 18_400,
  oracleUpdatesPerDay: 43_200,
}

export const tvlHistory = [
  { month: "Mar", tvl: 41 }, { month: "Apr", tvl: 68 }, { month: "May", tvl: 92 },
  { month: "Jun", tvl: 121 }, { month: "Jul", tvl: 139 }, { month: "Aug", tvl: 174 },
  { month: "Sep", tvl: 203 }, { month: "Oct", tvl: 248 }, { month: "Nov", tvl: 286 },
  { month: "Dec", tvl: 312 },
]

export const chainBreakdown = [
  { chain: "Solana", collateralUsd: 171_300_000, share: 54.8, color: "#F97316" },
  { chain: "Base", collateralUsd: 78_100_000, share: 25.0, color: "#FACC15" },
  { chain: "Robinhood", collateralUsd: 63_000_000, share: 20.2, color: "#84CC16" },
]

export const oracleSources = [
  { name: "Pyth", role: "Primary", status: "Healthy", latencyMs: 410 },
  { name: "Chainlink", role: "Secondary", status: "Healthy", latencyMs: 620 },
  { name: "DEX TWAP (5m)", role: "Manipulation guard", status: "Healthy", latencyMs: 300 },
]
