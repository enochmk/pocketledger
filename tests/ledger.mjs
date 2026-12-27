import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  total,
  balance,
  post,
  iso,
  range,
  report,
  money,
  upgradeBook,
  removeWallet,
} from "../src/ledger.ts";
import { seal, open, hex } from "../src/vault.ts";
const transfer = {
  id: "t",
  wallet: "0",
  to: "2",
  date: iso(),
  kind: "Transfer",
  amount: 10000,
  fee: 200,
  note: "",
  category: "Transfer",
  labels: "",
  created: 1,
};
test("five wallets, atomic fees, duplicate submission and correction", () => {
  let b = initial();
  b.wallets = initial(true).wallets;
  assert.equal(total(b), 250000);
  assert.throws(() => post(b, { ...transfer, to: "0" }));
  b = post(b, transfer);
  assert.equal(post(b, transfer), b);
  b = post(b, {
    ...transfer,
    id: "e",
    kind: "Expense",
    amount: 3500,
    wallet: "2",
    to: "",
    fee: 0,
    category: "Food and Drinks / Lunch",
  });
  b = post(b, {
    ...transfer,
    id: "i",
    kind: "Income",
    amount: 50000,
    to: "",
    fee: 0,
  });
  assert.equal(total(b), 296300);
  assert.equal(balance(b, b.wallets[0]), 239800);
  assert.equal(balance(b, b.wallets[2]), 36500);
  assert.equal(report(b, iso(), iso()).net, 46300);
  assert.equal(report(b, iso(), iso(), "Food and Drinks").expenses, 3500);
  assert.equal(total(post(b, { ...transfer, void: true }, true)), 296500);
});
test("precision and week boundary", () => {
  assert.throws(() => money("3.111"));
  assert.equal(money("25.50"), 2550);
  assert.equal(range("Week", "2026-12-27").start, "2026-12-21");
});
test("deleting a wallet removes its linked records and history", () => {
  let b = initial();
  b.wallets = initial(true).wallets;
  b = post(b, { ...transfer, id: "t" });
  b = post(b, { ...transfer, id: "t", note: "edited" }, true);
  b = post(b, {
    ...transfer,
    id: "keep",
    kind: "Expense",
    wallet: "1",
    to: "",
    amount: 1000,
    fee: 0,
    category: "Food and Drinks",
  });
  const next = removeWallet(b, "0");
  assert.equal(next.wallets.some((w) => w.id === "0"), false);
  assert.equal(next.records.some((e) => e.id === "t"), false);
  assert.equal(next.records.some((e) => e.id === "keep"), true);
  assert.equal(next.history.some((e) => e.wallet === "0"), false);
  assert.equal(balance(next, next.wallets.find((w) => w.id === "2")), 30000);
});
test("legacy wallet icons and colours upgrade to appearance keys", () => {
  const b = initial(true);
  const upgraded = upgradeBook({
    ...b,
    wallets: [
      { id: "m", name: "MTN MoMo", opening: 0, date: iso(), icon: 2 },
      { id: "c", name: "Cash", opening: 0, date: iso(), icon: 1, green: true },
    ],
  });
  assert.equal(upgraded.wallets[0].icon, "mobile");
  assert.equal(upgraded.wallets[0].color, "amber");
  assert.equal(upgraded.wallets[1].icon, "cash");
  assert.equal(upgraded.wallets[1].color, "emerald");
  assert.equal("green" in upgraded.wallets[1], false);
});
test("backup round trip and wrong recovery key", () => {
  const b = initial(true),
    k = hex(crypto.getRandomValues(new Uint8Array(32))),
    saved = seal(b, k, crypto.getRandomValues(new Uint8Array(24)));
  assert.deepEqual(open(saved, k), b);
  assert.throws(() => open(saved, "00".repeat(32)));
});
test("legacy shopping and subscription data upgrades into dynamic lists", () => {
  const legacy = {
    ...initial(true),
    items: [
      {
        id: "a",
        name: "fruit",
        quantity: 2,
        estimate: 12000,
        actual: 20000,
        paid: "e",
      },
    ],
    template: [
      { id: "t", name: "rice", quantity: 1, estimate: 4500, actual: 0 },
    ],
    subs: [
      {
        id: "s",
        name: "Streaming",
        amount: 6000,
        wallet: "0",
        date: "2027-01-01",
        cycle: "Monthly",
        category: "Life and Entertainment",
      },
    ],
  };
  delete legacy.lists;
  const upgraded = upgradeBook(legacy);
  assert.equal(upgraded.lists.length, 3);
  assert.equal(upgraded.lists[0].name, "Shopping List");
  assert.equal(upgraded.lists[0].items[0].amount, 20000);
  assert.equal(upgraded.lists[0].items[0].done, true);
  assert.equal(upgraded.lists[1].items[0].amount, 4500);
  assert.equal(upgraded.lists[1].items[0].done, false);
  assert.equal(upgraded.lists[2].name, "Subscriptions");
  assert.match(upgraded.lists[2].items[0].note, /Monthly/);
  assert.equal("items" in upgraded, false);
  assert.equal("template" in upgraded, false);
  assert.equal("subs" in upgraded, false);
});
test("custom lists stay intact and legacy fields are dropped", () => {
  const custom = {
    id: "l",
    name: "Recreational List",
    created: 1,
    items: [
      {
        id: "i",
        name: "Board games",
        note: "",
        quantity: 1,
        amount: 0,
        done: false,
      },
    ],
  };
  const upgraded = upgradeBook({
    ...initial(),
    lists: [custom],
    items: [
      { id: "x", name: "old", quantity: 1, estimate: 100, actual: 0 },
    ],
  });
  assert.deepEqual(upgraded.lists, [custom]);
  assert.equal("items" in upgraded, false);
});
test("legacy encrypted backups still open and migrate", () => {
  const legacy = {
    ...initial(true),
    items: [
      { id: "a", name: "fruit", quantity: 1, estimate: 12000, actual: 0 },
    ],
    template: [],
    subs: [],
  };
  delete legacy.lists;
  const k = hex(crypto.getRandomValues(new Uint8Array(32))),
    saved = seal(legacy, k, crypto.getRandomValues(new Uint8Array(24)));
  const opened = upgradeBook(open(saved, k));
  assert.equal(opened.lists[0].name, "Shopping List");
  assert.equal("items" in opened, false);
});
