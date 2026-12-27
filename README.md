# PocketLedger

Developed by EnochMK. Personal beta for testing with fictional GHS records.

## Run locally

Use the workspace launcher `../start-pocketledger.command` for Android. On another machine with Node, the Android SDK and a configured emulator, run `npm ci` and `npm run android`. Use `npm run web` for a browser preview. Each installation or browser origin has separate data.

## Try the ledger

1. Open More → Settings → Reset options → Replace with demo data. This overwrites current records, so use an isolated test installation. The starting total is GH₵2,492.
2. Use + to transfer GH₵100 from Bank to MTN MoMo with a GH₵2 fee. The balance should be GH₵2,490.
3. Spend GH₵35 from MTN MoMo. Reopen the app and verify GH₵2,455. Tap the wallet to inspect its statement.
4. Set a monthly food budget, then open it to inspect contributing transactions.
5. Under More → Backup, create an encrypted backup and store the two parts separately. Verify the preview before replacing any data.

## Test boundaries

The Android ledger uses an encrypted snapshot in SQLite and a key in SecureStore. Device authentication is optional. The browser preview uses plain local storage. Manual entries only. Renewals are shown in the app. No bank connections, payment initiation, cloud sync or background reminders.

Run `npm test`, `npx @expo/agent-cli typecheck`, `npx @expo/agent-cli lint` and `npx @expo/agent-cli smoke --android` for the local checks.
