# MemeLend

**Borrow USDC against your memecoins without selling them.**

MemeLend is a lending app for memecoins. You lock tokens such as WIF, BONK, DEGEN or HOODCAT as collateral and borrow
USDC against them. Lenders deposit USDC into pools and earn the interest borrowers pay. Positions settle on
**Robinhood Chain**, and collateral can also come from **Solana** and **Base**. It is bridged into a MemeLend vault on
Robinhood Chain, so you can borrow against any of the three chains in one place.

Memecoins move fast, so MemeLend is built around strict risk limits. Every token gets a risk score and a
conservative loan-to-value (LTV) cap, prices come from several oracles, and unhealthy positions are liquidated within seconds.

> **Status:** this is a working UI prototype. Market data, pools, protocol stats and the liquidation feed are mock data,
> and no smart contracts are deployed. Wallet connections are real (testnet/devnet), and **test mode** lets you try
> every flow end to end with simulated wallets and balances. See [Try it in test mode](#try-it-in-test-mode).

## How it works

### 1. Every token is scored

The risk engine looks at three things for each token:

- **Liquidity depth**: can the collateral be sold during a liquidation without crashing the price?
- **Holder concentration**: what share of supply do the top 10 wallets hold?
- **7-day volatility**: how violently does the price swing?

These combine into a **risk score from 0 to 100** (higher is safer) and a tier, which sets how much you can borrow:

| Tier | Examples | Max LTV | Liquidation threshold |
| --- | --- | --- | --- |
| Blue-chip meme | BONK, WIF, PEPE | 25% | 35% |
| Established | DEGEN, BRETT, POPCAT, HOODCAT, MEW | 15–20% | 25–30% |
| New | ROBINU, MOCHI, CASHDOG, SLERF | 10% | 18% |
| Not eligible | tokens with under $1M liquidity | 0% | n/a |

So $10,000 of WIF lets you borrow up to $2,500 USDC. These limits are deliberately low: a memecoin can drop 50% in a day,
and the low LTV leaves room for that.

### 2. Health factor and liquidation

Each loan has a **health factor**:

```
health factor = collateral value × liquidation threshold ÷ debt
```

Above 1.0 the position is safe. If the price falls far enough to push it below 1.0, the position is open to
liquidation. A liquidator bot repays the debt and takes the collateral plus a **liquidation bonus** (about 8%, or 15% for
New-tier tokens), then sells it through a DEX aggregator on the collateral's chain (Jupiter, Aerodrome or a Robinhood Chain DEX).
Before you confirm a loan, the app shows its health factor, **liquidation price** and how far the price can drop before liquidation.

### 3. Prices you can trust

Collateral is priced by **Pyth** (primary), with **Chainlink** as a backup and a **5-minute DEX TWAP** as a
manipulation guard. A price that moves more than ±3% from the guard is rejected, so one big trade can't trigger a
wave of liquidations. Every market shows its oracle sources and how fresh the price is.

### 4. Lenders pick their risk

USDC lenders don't share one big pool. They choose an **isolated pool** by risk tier, and a bad loan in the Degen pool
can't touch Prime lenders:

| Pool | Accepts | Max LTV | Supply APY (mock) |
| --- | --- | --- | --- |
| Prime | blue-chip memes (risk score 75+) | 25% | ~7% |
| Standard | established memes (50+) | 20% | ~11% |
| Degen | new memes (30+) | 10% | ~24% |

## A tour of the app

| Route | What you can do |
| --- | --- |
| `/markets` | Browse every token with its price, liquidity, holder concentration, volatility, risk score, max LTV and live oracle panel. **Buy** or **sell** any token (in test mode). |
| `/borrow` | Pick collateral, choose an amount and an LTV, and see the health gauge, liquidation price and interest update live. Then confirm the loan. For Solana or Base collateral, the app shows the bridge route, fee and expected time. |
| `/dashboard` | Your net worth, open positions with LTV bars and health, and actions to **repay**, **add collateral**, **borrow more** or **withdraw**. Includes your lending deposits and activity history. |
| `/earn` | Compare the USDC lender pools: TVL, utilization, APY history and bad debt. |
| `/liquidations` | A live feed of liquidations as they happen, a watchlist of positions close to the edge, and leaderboards of the liquidation bots. |
| `/stats` | Protocol-wide numbers: TVL against the $500M target, borrowers against the 1M target, TVL growth and collateral by chain. |
| `/wallet-test` | Wallet diagnostics: run a step-by-step check of any real or simulated wallet on any chain. |

The interface is neo-brutalist (thick borders, hard shadows, loud colours) and has a full **dark mode**. Use the sun/moon toggle in the header.

## Try it in test mode

You don't need a browser extension or testnet tokens to use the app.

1. Start the app (`yarn install && yarn dev`) and open http://localhost:5173.
2. Click **Connect wallet** and switch on **Test mode**.
3. Pick a chain and a simulated wallet (MetaMask, Coinbase, Rabby, Robinhood Wallet, Phantom, Solflare or Backpack).
4. Set your **starting balance**: gas money (ETH on Robinhood Chain and Base, SOL on Solana) plus USDC. Then connect.
5. Go to **Markets** and buy a memecoin with your USDC or ETH/SOL.
6. Go to **Borrow**, lock it as collateral and take out a USDC loan. You also need a Robinhood Chain wallet connected, because loans settle there.
7. Open the **Dashboard** to see the live position, then repay, add collateral, borrow more or withdraw.

Every action is checked against your balances and LTV limits, burns a little gas and appears in your activity
history. It is all stored in your browser, so it survives a reload. You can also make a simulated wallet misbehave
(reject the request, sit on the wrong network, respond slowly, refuse to sign or stay locked) to see how the app handles it.

## Getting started

Requires Node.js and [Yarn 1](https://classic.yarnpkg.com/).

```bash
yarn install
yarn dev           # frontend http://localhost:5173 + backend http://localhost:4003
yarn build         # builds frontend (tsc + vite) and backend (tsc)
```

Run separately: `yarn dev:frontend` or `yarn dev:backend`.

## Project structure

```
memelend/
├── package.json          # yarn workspaces root
├── frontend/             # Vite + React + TypeScript + Tailwind CSS v4 + shadcn/ui + react-router
│   ├── components.json   # shadcn/ui config
│   └── src/
│       ├── components/ui/    # shadcn components, restyled neo-brutalist
│       ├── components/       # layout shell, oracle panel, health gauge, wallet UI, shared bits
│       ├── data/             # mock market, pool, position and stats data
│       ├── lib/wallet/       # wallet connections, simulated wallets, test-mode ledger
│       └── pages/            # Markets, Borrow, Dashboard, Earn, Liquidations, Stats, WalletTest
└── backend/              # minimal Express + TypeScript mock JSON API
    └── src/data/         # copy of the mock data
```

## Wallets

`frontend/src/lib/wallet/` connects one wallet per chain, with no web3 dependencies:

| Chain | Network (default) | Discovery |
| --- | --- | --- |
| Robinhood Chain | Testnet · chain id 46630 | EIP-6963, fallback `window.ethereum` |
| Base | Sepolia · chain id 84532 | EIP-6963, fallback `window.ethereum` |
| Solana | Devnet | Wallet Standard, fallback `window.phantom.solana` / `window.solflare` |

EVM wallets are asked to switch (or add) the network when on the wrong chain. Balances are read from public RPCs
(override with `VITE_ROBINHOOD_RPC_URL`, `VITE_BASE_RPC_URL`, `VITE_SOLANA_RPC_URL`). Sessions are remembered and
silently restored on reload.

**Test-mode internals:** simulated wallets settle on a local ledger (`frontend/src/lib/wallet/ledger.ts`, kept in
`localStorage`). Defaults are 0.5 ETH / 5 SOL of gas plus 10,000 USDC, and swaps charge a 0.3% fee plus gas. Solana sim wallets
sign with real Ed25519 keys. **`/wallet-test`** runs detect → connect → network check/switch → balance → sign → verify →
events → disconnect, with a log.

## Mock API (backend)

`GET /api/health`, `/api/markets`, `/api/markets/:symbol`, `/api/positions`, `/api/pools`,
`/api/liquidations`, `/api/stats`, `/api/oracle/prices`.
The Vite dev server proxies `/api` to `http://localhost:4003`. The UI currently reads its mock data
directly from `frontend/src/data`.

## Theme

Neo-brutalist: off-white `#FFFDF5` background, 3px black borders, hard `4px 4px 0 #000` shadows (no blur),
Archivo Black headings + Space Grotesk body, accents yellow `#FACC15`, lime `#84CC16`, orange `#F97316`,
hot red `#EF4444` for danger. No purple/violet.

**Dark mode** follows the OS setting until you pick one, which is saved in `localStorage` (`memelend.theme`). Under
`.dark`, Tailwind's `black`/`white` are remapped to cream lines and dark surfaces, and hard shadows use `var(--shadow)`.
Solid accent tiles (`bg-yellow`, `bg-lime`, `bg-orange`, `bg-red`, `bg-black`) keep the light palette inside them. Use
`var(--shadow)` / `border-black` / `bg-white` rather than literal hex colours, and both themes work automatically.

## Tests

```bash
yarn test                          # all tests (Vitest)
yarn workspace frontend test:watch # watch mode
```

| File | Covers |
| --- | --- |
| `frontend/src/lib/wallet/encoding.test.ts` | base58, unit formatting, chain configs |
| `frontend/src/lib/wallet/simulated.test.ts` | simulated wallets: every test-mode scenario, Ed25519 signatures, gas funding |
| `frontend/src/lib/wallet/ledger.test.ts` | ledger rules: funding, buy/sell, LTV limits, repay caps, gas, atomic failures |
| `frontend/src/components/wallet/wallet-ui.test.tsx` | starting-balance form, connect dialog, Buy/Sell dialog (jsdom) |
| `frontend/src/pages/pages.test.tsx` | Borrow and Dashboard flows with simulated wallets, theme toggle (jsdom) |

## Contributing

Issues and pull requests are welcome. Run `yarn build` (typecheck + build), `yarn test` and `yarn lint` before opening a PR.

## License

[MIT](LICENSE) © 2026 MemeLend developers
