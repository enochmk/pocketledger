import { xchacha20poly1305 } from "@noble/ciphers/chacha.js";
import { bytesToHex, hexToBytes } from "@noble/ciphers/utils.js";
import type { Book } from "./ledger";
export const hex = bytesToHex;
export function seal(b: Book, key: string, nonce: Uint8Array) {
  const bytes = new TextEncoder().encode(JSON.stringify(b));
  return (
    "PL1" +
    hex(nonce) +
    hex(xchacha20poly1305(hexToBytes(key), nonce).encrypt(bytes))
  );
}
export function open(text: string, key: string): Book {
  try {
    if (!text.startsWith("PL1") || key.length !== 64) throw Error();
    const data = xchacha20poly1305(
      hexToBytes(key),
      hexToBytes(text.slice(3, 51)),
    ).decrypt(hexToBytes(text.slice(51)));
    const b = JSON.parse(new TextDecoder().decode(data));
    if (
      b.version !== 1 ||
      !["wallets", "records", "history", "categories", "budgets"].every((k) =>
        Array.isArray(b[k]),
      ) ||
      !(
        Array.isArray(b.lists) ||
        ["items", "template", "subs"].every((k) => Array.isArray(b[k]))
      )
    )
      throw Error();
    return b;
  } catch {
    throw Error(
      "Cannot open this backup. Check the full backup and recovery key.",
    );
  }
}
