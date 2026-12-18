# MemeLend

Multi-asset crypto lending protocol on Robinhood Chain: deposit memecoins as collateral, borrow USDC.
Collateral from Solana and Base is also accepted.

## Structure

```
memelend/
├── package.json          # npm workspaces root
├── frontend/             # Vite + React + TypeScript + Tailwind CSS v4 + shadcn/ui + react-router
│   ├── components.json   # shadcn/ui config
│   └── src/
│       ├── components/ui/    # shadcn components, restyled neo-brutalist
│       ├── components/       # layout shell, oracle panel, health gauge, shared bits
│       ├── data/             # mock data (TypeScript)
│       └── pages/            # Markets, Borrow, Dashboard, Earn, Liquidations, Stats
└── backend/              # minimal Express + TypeScript mock JSON API
    └── src/data/         # copy of the mock data
```

## Getting started

```bash
npm install
npm run dev        # frontend http://localhost:5173 + backend http://localhost:4003
npm run build      # builds frontend (tsc + vite) and backend (tsc)
```

Run separately: `npm run dev:frontend` or `npm run dev:backend`.

## Pages

| Route | Page |
| --- | --- |
| `/markets` | Markets table per token: liquidity depth, top-10 holder concentration, 7d volatility, risk score, max LTV, oracle panel |
| `/borrow` | Deposit & borrow flow with health factor gauge, liquidation price, cross-chain note, confirm dialog |
| `/dashboard` | User positions with LTV bars, health, repay / add collateral dialogs, lending and activity tabs |
| `/earn` | Isolated USDC lender pools by risk tier (Prime / Standard / Degen) with variable APY |
| `/liquidations` | Live liquidation feed (health < 1.0), at-risk watchlist, liquidation bots |
| `/stats` | Protocol stats with $500M TVL and 1M borrower targets, TVL growth, chain breakdown |
| `/wallet-test` | Wallet tester: pick a chain and wallet (real or simulated) and run connection diagnostics |

## Wallets

`frontend/src/lib/wallet/` connects one wallet per chain, with no web3 dependencies:

| Chain | Network (default) | Discovery |
| --- | --- | --- |
| Robinhood Chain | Testnet · chain id 46630 | EIP-6963, fallback `window.ethereum` |
| Base | Sepolia · chain id 84532 | EIP-6963, fallback `window.ethereum` |
| Solana | Devnet | Wallet Standard, fallback `window.phantom.solana` / `window.solflare` |

EVM wallets are asked to switch (or add) the network when on the wrong chain. Balances are read from public RPCs
(override with `VITE_ROBINHOOD_RPC_URL`, `VITE_BASE_RPC_URL`, `VITE_SOLANA_RPC_URL`). Sessions are remembered and
silently restored on reload. The Borrow flow requires a wallet on the collateral chain plus Robinhood Chain.

**Test mode** (toggle in the connect dialog or on `/wallet-test`) adds simulated wallets (MetaMask, Coinbase,
Rabby, Robinhood Wallet, Phantom, Solflare, Backpack) that need no extension, plus scripted scenarios: happy path,
user rejects, wrong network, slow wallet, rejects signature, locked. Simulated wallets really connect: before connecting you pick a
**starting balance**: gas money in ETH on Robinhood/Base or SOL on Solana (default 0.5 ETH / 5 SOL) plus USDC (default
10,000). Memecoins aren't funded: **buy them on Markets** (Buy on any row; pay with USDC or ETH/SOL, 0.3% swap fee
plus gas), or sell them back. Borrow, repay, add collateral, borrow more and withdraw then settle on a local simulated ledger
(`frontend/src/lib/wallet/ledger.ts`, kept in `localStorage`). Balances are checked, gas is burned per transaction,
LTV limits are enforced, and the Dashboard and sidebar show that wallet's live positions, balances and activity. **`/wallet-test`** runs a diagnostic on one
wallet for one chain: detect → connect → network check/switch → balance → sign → verify (real Ed25519 check on
Solana) → events → disconnect, with a log.

## Mock API (backend)

`GET /api/health`, `/api/markets`, `/api/markets/:symbol`, `/api/positions`, `/api/pools`,
`/api/liquidations`, `/api/stats`, `/api/oracle/prices`.
The Vite dev server proxies `/api` to `http://localhost:4003`. The UI currently reads its mock data
directly from `frontend/src/data`.

## Theme

Neo-brutalist: off-white `#FFFDF5` background, 3px black borders, hard `4px 4px 0 #000` shadows (no blur),
Archivo Black headings + Space Grotesk body, accents yellow `#FACC15`, lime `#84CC16`, orange `#F97316`,
hot red `#EF4444` for danger. No purple/violet.

**Dark mode:** sun/moon toggle in the header. It follows the OS setting until you pick one, which is saved in
`localStorage` (`memelend.theme`). Under `.dark`, Tailwind's `black`/`white` are remapped to cream lines and dark
surfaces, and hard shadows use `var(--shadow)`. Solid accent tiles (`bg-yellow`, `bg-lime`, `bg-orange`, `bg-red`,
`bg-black`) keep the light palette inside them, so use `var(--shadow)` / `border-black` / `bg-white` rather than literal
hex colours and both themes work automatically.

## Tests

```bash
npm test                         # all tests (Vitest)
npm run test:watch -w frontend   # watch mode
```

| File | Covers |
| --- | --- |
| `frontend/src/lib/wallet/encoding.test.ts` | base58, unit formatting, chain configs |
| `frontend/src/lib/wallet/simulated.test.ts` | simulated wallets: every test-mode scenario, Ed25519 signatures, gas funding |
| `frontend/src/lib/wallet/ledger.test.ts` | ledger rules: funding, buy/sell, LTV limits, repay caps, gas, atomic failures |
| `frontend/src/components/wallet/wallet-ui.test.tsx` | starting-balance form, connect dialog, Buy/Sell dialog (jsdom) |
| `frontend/src/pages/pages.test.tsx` | Borrow and Dashboard flows with simulated wallets, theme toggle (jsdom) |

## Contributing

Issues and pull requests are welcome. Run `npm run build` (typecheck + build), `npm test` and `npm run lint -w frontend` before opening a PR.

## License

[MIT](LICENSE) © 2026 MemeLend developers
