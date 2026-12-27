export const kinds = ["Expense", "Income", "Transfer", "Adjustment"] as const;
export type Entry = {
  id: string;
  kind: (typeof kinds)[number];
  wallet: string;
  to: string;
  amount: number;
  fee: number;
  date: string;
  category: string;
  note: string;
  labels: string;
  created: number;
  void?: boolean;
};
export type Wallet = {
  id: string;
  name: string;
  opening: number;
  date: string;
  archived?: boolean;
  icon: number;
  green?: boolean;
};
export type Budget = {
  category: string;
  period: string;
  limit: number;
  threshold: number;
};
export type Item = {
  id: string;
  name: string;
  quantity: number;
  estimate: number;
  actual: number;
  paid?: string;
};
export type Subscription = {
  id: string;
  name: string;
  amount: number;
  wallet: string;
  date: string;
  cycle: string;
  category: string;
  prices?: { date: string; amount: number }[];
};
export type Book = {
  version: 1;
  wallets: Wallet[];
  records: Entry[];
  history: Entry[];
  categories: string[];
  budgets: Budget[];
  items: Item[];
  template: Item[];
  subs: Subscription[];
  masked: boolean;
};
export const id = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2);
export const iso = (d = new Date()) => d.toISOString().slice(0, 10);
export const shift = (date: string, n: number) =>
  iso(new Date(Date.parse(date) + n * 86400000));
export function valid(date: string) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(date) &&
    Number.isFinite(Date.parse(date)) &&
    iso(new Date(date)) === date
  );
}
export function advance(date: string, cycle: string) {
  if (cycle === "Weekly") return shift(date, 7);
  const d = new Date(date),
    day = d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth() + (cycle === "Monthly" ? 1 : 12), 1);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
  d.setUTCDate(Math.min(day, last.getUTCDate()));
  return iso(d);
}
export function range(period: string, end = iso()) {
  const d = new Date(end);
  let start = end,
    previous = shift(end, -1),
    priorEnd = previous;
  if (period === "Week") {
    start = shift(end, -((d.getUTCDay() + 6) % 7));
    previous = shift(start, -7);
    priorEnd = shift(end, -7);
  }
  if (period === "Month") {
    start = end.slice(0, 8) + "01";
    const last = shift(start, -1);
    previous = last.slice(0, 8) + "01";
    priorEnd =
      previous.slice(0, 8) +
      String(Math.min(+last.slice(8), +end.slice(8))).padStart(2, "0");
  }
  return { start, end, previous, priorEnd };
}
export function money(text: string, signed = false) {
  if (!(signed ? /^-?\d+(\.\d{1,2})?$/ : /^\d+(\.\d{1,2})?$/).test(text.trim()))
    throw Error("Enter a GHS amount with up to two decimal places.");
  const v = Math.round(Number(text) * 100);
  if (!Number.isSafeInteger(v) || Math.abs(v) > 1e12)
    throw Error("Amount too large.");
  return v;
}
export function positive(text: string) {
  const v = money(text);
  if (v <= 0) throw Error("Enter an amount above zero.");
  return v;
}
export const format = (v: number) =>
  (v < 0 ? "−" : "") +
  "GH₵" +
  (Math.abs(v) / 100).toFixed(2).replace(/\B(?=(\d{3})+\.)/g, ",");
export const sources = [
  "Salary",
  "Freelance",
  "Business",
  "Interest",
  "Gifts",
  "Other",
];
export const fees = "Financial Charges";
export function initial(demo = false): Book {
  const date = shift(iso(), -90);
  const wallets = [
    "Bank",
    "Cash",
    "MTN MoMo",
    "AirtelTigo Money",
    "Telecel Cash",
  ].map((name, icon) => ({
    name,
    icon,
    id: String(icon),
    date,
    opening: demo ? [200000, 15000, 30000, 5000, 0][icon] : 0,
  }));
  const categories = [
    "Food and Drinks",
    "Transportation",
    "Shopping",
    "Housing/Family",
    "Vehicles",
    "Life and Entertainment",
    "Communications/PC",
    "Work",
    fees,
    "Other",
  ];
  const records: Entry[] = demo
    ? [
        "Breakfast",
        "Trotro",
        "Groceries",
        "Data bundle",
        "Lunch",
        "Fuel",
        "Dinner",
        "Taxi",
        "Freelance",
      ].map((note, i) => ({
        id: id(),
        kind: i === 8 ? "Income" : "Expense",
        date: shift(iso(), -[0, 0, 1, 2, 3, 4, 5, 6, 0][i]),
        category: i === 8 ? note : categories[[0, 1, 2, 6, 0, 4, 0, 1][i]],
        wallet: String([2, 1, 0, 2, 1, 0, 2, 1, 0][i]),
        amount: [25, 8, 110, 40, 35, 200, 60, 30, 500][i] * 100,
        fee: 0,
        to: "",
        labels: "",
        note,
        created: Date.now() - i,
      }))
    : [];
  return {
    version: 1,
    wallets,
    records,
    history: [],
    categories,
    budgets: demo
      ? [{ category: "All", period: "Month", limit: 150000, threshold: 80 }]
      : [],
    items: [],
    template: [],
    subs: [],
    masked: false,
  };
}
export function effect(e: Entry, w: string) {
  if (e.void) return 0;
  if (e.kind === "Transfer" && e.to === w) return e.amount;
  return e.wallet === w
    ? ["Expense", "Transfer"].includes(e.kind)
      ? -e.amount - e.fee
      : e.amount
    : 0;
}
export const balance = (b: Book, w: Wallet, end = iso()) =>
  w.date > end
    ? 0
    : b.records.reduce(
        (s, e) => s + (e.date <= end ? effect(e, w.id) : 0),
        w.opening,
      );
export const active = (b: Book) => b.wallets.filter((w) => !w.archived);
export const total = (b: Book, end = iso()) =>
  b.wallets.reduce((s, w) => s + balance(b, w, end), 0);
export function spend(e: Entry, c = "All") {
  if (e.void) return 0;
  if (e.kind === "Transfer") return c === "All" || c === fees ? e.fee : 0;
  return e.kind === "Expense" &&
    (c === "All" || e.category.split(" / ")[0] === c)
    ? e.amount
    : 0;
}
export function report(b: Book, start: string, end: string, c = "All") {
  const rows = b.records.filter(
    (e) => !e.void && e.date >= start && e.date <= end,
  );
  const expenses = rows.reduce((s, e) => s + spend(e, c), 0);
  const income = rows.reduce(
    (s, e) => s + (e.kind === "Income" ? e.amount : 0),
    0,
  );
  return {
    rows,
    expenses,
    income,
    net: income - expenses,
    charges: rows.reduce((s, e) => s + e.fee, 0),
  };
}
export function post(b: Book, e: Entry, edit = false): Book {
  const old = b.records.find((r) => r.id === e.id);
  if (old && !edit) return b;
  if (!valid(e.date) || e.date > iso())
    throw Error("Use a valid date through today (YYYY-MM-DD).");
  if (
    !Number.isSafeInteger(e.amount) ||
    !e.amount ||
    (e.amount < 0 && e.kind !== "Adjustment") ||
    !Number.isSafeInteger(e.fee) ||
    e.fee < 0 ||
    (e.kind !== "Transfer" && e.fee)
  )
    throw Error("Check the amount and fee.");
  if (e.kind === "Transfer" && e.wallet === e.to)
    throw Error("Choose two different wallets.");
  for (const key of e.kind === "Transfer" ? [e.wallet, e.to] : [e.wallet]) {
    const w = active(b).find((x) => x.id === key);
    if (!w || w.date > e.date)
      throw Error("Choose a wallet open on this date.");
  }
  if (e.kind === "Adjustment" && !e.note.trim())
    throw Error("Explain the adjustment.");
  const linked = b.items.some((item) => item.paid === e.id);
  if (
    linked &&
    old &&
    !e.void &&
    (old.amount !== e.amount || e.kind !== "Expense")
  )
    throw Error("Reverse this checkout and enter the corrected item costs.");
  const next = {
    ...b,
    items:
      linked && e.void
        ? b.items.map((item) =>
            item.paid === e.id ? { ...item, paid: undefined, actual: 0 } : item,
          )
        : b.items,
    records: [e, ...b.records.filter((r) => r.id !== e.id)],
    history: old ? [old, ...b.history] : b.history,
  };
  if (next.wallets.some((w) => w.archived && balance(next, w) !== 0))
    throw Error("Reopen the archived wallet first.");
  return next;
}
