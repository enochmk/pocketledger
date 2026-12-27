import type { Book } from "./ledger";
const name = "pocketledger-v1";
export function read(): Book | null {
  return JSON.parse(localStorage.getItem(name) ?? "null");
}
export function write(b: Book) {
  localStorage.setItem(name, JSON.stringify(b));
}
export function lockSetting() {
  return false;
}
export function setLock(value: boolean) {
  throw Error("Device lock is available on Android.");
}
