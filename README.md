# PocketLedger

**An offline-first personal finance app for tracking bank, cash and mobile money wallets, spending, budgets and subscriptions — built with Expo and React Native.**

Developed by [EnochMK](https://github.com/enochmk).

![PocketLedger home screen](docs/screenshot.png)

> **Personal beta.** Use fictional records while testing. PocketLedger only records movements you enter by hand — it never connects to a bank or mobile money account, and never initiates payments.

## Features

- **Wallets** — track bank accounts, cash, MTN MoMo, Telecel Cash, AirtelTigo Money and custom wallets, each with its own opening balance and statement. Archive a wallet without losing its history.
- **Records** — add expenses, income, transfers (with optional fees) and adjustments. Search, filter, edit, duplicate or reverse records, with previous versions kept as history.
- **Spending overview** — day, week and month spending charts, category breakdowns, trends and period comparisons. Hide balances with one tap.
- **Budgets** — set spending limits per category with an optional warning threshold, and see remaining or overspent amounts alongside the contributing transactions.
- **Shopping lists** — plan items with quantities and estimated prices, record actual prices, confirm purchases as expenses, and reuse weekly templates.
- **Subscriptions** — track renewal dates, billing cycles and price history, with upcoming renewals listed and confirm, skip or cancel actions.
- **Labels and categories** — custom labels and editable categories that keep past records intact.
- **Privacy** — encrypted on-device storage, optional device authentication on Android, and encrypted backups split between a backup payload and a recovery key.
- **Ghana cedis by default** — amounts are stored as integer pesewas and shown in GHS (GH₵).

## Tech stack

- [Expo](https://expo.dev) SDK 58, React Native 0.88 and React 19
- [Expo Router](https://docs.expo.dev/router/introduction/) with TypeScript
- `expo-sqlite` key-value store and `expo-secure-store` on Android; `localStorage` in the browser preview
- XChaCha20-Poly1305 authenticated encryption via `@noble/ciphers` for the on-device snapshot and backups
- `lucide-react-native` icons and `react-native-gifted-charts`

## Getting started

### Prerequisites

- A current Node.js LTS release and npm
- For Android: Android Studio with the Android SDK and an emulator configured (or a connected device)
- `npx @expo/agent-cli` is used for the optional typecheck, lint and smoke-test commands

### Install and run

```bash
npm ci

npm run android   # Android emulator or device
npm run web       # browser preview
npm run ios       # iOS simulator, where available
```

Each installation or browser origin keeps its own separate data. On Android the ledger is stored as an encrypted snapshot with its key in SecureStore. The browser preview stores data unencrypted in `localStorage` and has no device lock.

### Try the ledger

1. Open **More → Settings → Reset options → Replace with demo data**. This overwrites current records, so use an isolated test installation. The starting total should be **GH₵2,492**.
2. Use **+** to transfer **GH₵100** from Bank to MTN MoMo with a **GH₵2** fee. The total should become **GH₵2,490**.
3. Spend **GH₵35** from MTN MoMo. Reopen the app and verify **GH₵2,455**. Tap the wallet to inspect its statement.
4. Set a monthly food budget, then open it to inspect the contributing transactions.
5. Under **More → Backup**, create an encrypted backup and store the two parts (backup payload and recovery key) separately. Verify the preview before replacing any data.

### Checks

```bash
npm test                              # ledger unit tests
npx @expo/agent-cli typecheck         # TypeScript
npm run lint                          # ESLint
npx @expo/agent-cli smoke --android   # dev server + app smoke test
```

## Project structure

```text
src/
  app/            Expo Router screens and layout
  Home.tsx        Home and reports
  Records.tsx     Records, Add form and wallet screens
  Plans.tsx       Budgets, shopping lists and subscriptions
  More.tsx        Info, settings and backup
  ledger.ts       Domain model, balances and report calculations
  vault.ts        Backup and snapshot encryption
  store.ts        Browser persistence (localStorage)
  store.native.ts Android persistence (SQLite + SecureStore)
  Shell.tsx       App shell and navigation chrome
  ui.tsx          Shared UI primitives and design tokens
  charts.tsx      Donut and trend charts
  context.ts      Shared app context and quick-add types
tests/            Ledger tests
docs/             README assets
```

## Privacy and limits

- **Manual entries only.** There are no bank or mobile money connections, no payment initiation, no cloud sync and no background reminders.
- **Android storage:** the ledger is an encrypted snapshot in SQLite, with the encryption key in SecureStore. Device authentication (fingerprint or device PIN) is optional and can be enabled in settings.
- **Browser preview:** data is kept in plain `localStorage`; there is no device lock.
- **Backups:** backups are encrypted on-device. The backup payload and the recovery key are two separate parts — store them separately, because either one alone is useless.
- **Public repo hygiene:** use fictional data only. Do not commit real financial records, backups, recovery keys or personal data.

## License

MIT — see [LICENSE](LICENSE).
