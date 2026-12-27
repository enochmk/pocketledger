import storage from "expo-sqlite/kv-store";
import * as Secure from "expo-secure-store";
import { getRandomBytes } from "expo-crypto";
import { hex, seal, open } from "./vault";
import type { Book } from "./ledger";
const name = "pocketledger-v1";
export function read() {
  const saved = storage.getItemSync(name);
  if (!saved) return null;
  return open(saved, Secure.getItem(name) ?? "");
}
export function write(b: Book) {
  let key = Secure.getItem(name);
  if (!key) {
    if (storage.getItemSync(name)) throw Error("Missing device key.");
    key = hex(getRandomBytes(32));
    Secure.setItem(name, key);
  }
  storage.setItemSync(name, seal(b, key, getRandomBytes(24)));
}
export function lockSetting() {
  return Secure.getItem("lock") === "on";
}
export function setLock(value: boolean) {
  Secure.setItem("lock", value ? "on" : "off");
}
