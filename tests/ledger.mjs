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
  advance,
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
test("precision, week boundary and month end", () => {
  assert.throws(() => money("3.111"));
  assert.equal(money("25.50"), 2550);
  assert.equal(range("Week", "2026-12-27").start, "2026-12-21");
  assert.equal(advance("2028-01-31", "Monthly"), "2028-02-29");
});
test("backup round trip and wrong recovery key", () => {
  const b = initial(true),
    k = hex(crypto.getRandomValues(new Uint8Array(32))),
    saved = seal(b, k, crypto.getRandomValues(new Uint8Array(24)));
  assert.deepEqual(open(saved, k), b);
  assert.throws(() => open(saved, "00".repeat(32)));
});
test("reversing a shopping checkout releases all linked items", () => {
  const b = initial();
  const e = {
    ...transfer,
    kind: "Expense",
    fee: 0,
    to: "",
    category: "Shopping",
  };
  const paid = post(b, e);
  paid.items = [
    {
      id: "a",
      name: "fruit",
      quantity: 1,
      estimate: 12000,
      actual: 10000,
      paid: e.id,
    },
  ];
  assert.throws(() => post(paid, { ...e, amount: 9000 }, true));
  const undone = post(paid, { ...e, void: true }, true);
  assert.equal(undone.items[0].paid, undefined);
  assert.equal(total(undone), 0);
});
