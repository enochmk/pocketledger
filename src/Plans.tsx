import { useState } from "react";
import { View, Text } from "react-native";
import { useBook } from "./context";
import {
  active,
  advance,
  Book,
  id,
  iso,
  money,
  positive,
  post,
  range,
  report,
  valid,
} from "./ledger";
import {
  Button,
  colorForCategory,
  colors,
  DateField,
  Field,
  go,
  pale,
  Pick,
  Row,
  s,
  Section,
  Select,
  StepHeader,
  useAction,
} from "./ui";
import {
  ArrowLeft,
  Banknote,
  Check,
  ChevronRight,
  Hash,
  Package,
  Percent,
  Plus,
  Repeat,
  ShoppingBasket,
  Tag,
  Target,
} from "lucide-react-native";
import { WalletPick } from "./Records";
export function Budget() {
  const { b, save, show } = useBook(),
    { error, run } = useAction();
  const [period, P] = useState("Month"),
    [category, C] = useState("All"),
    [limit, L] = useState(""),
    [warning, W] = useState("80"),
    [bStep, setBStep] = useState(0);
  const others = b.budgets.filter(
    (x) => x.category !== category || x.period !== period,
  );
  return (
    <>
      {b.budgets.map((x) => {
        const { start, end } = range(x.period),
          spent = report(b, start, end, x.category).expenses,
          ratio = spent / x.limit;
        return (
          <View style={s.card} key={x.period + x.category}>
            <Row
              dot={
                x.category === "All" ? colors.brandPrimary : colorForCategory(x.category)
              }
              title={x.category + " · " + x.period}
              sub={show(spent) + " of " + show(x.limit)}
              right={
                show(Math.abs(x.limit - spent)) +
                (ratio > 1 ? " over" : " left")
              }
              onPress={() =>
                go("Records", {
                  start,
                  end,
                  category: x.category,
                  type: "Spending",
                })
              }
            />
            <View style={{ backgroundColor: pale, borderRadius: 8 }}>
              <View
                style={{
                  height: 10,
                  width: (Math.min(ratio, 1) * 100 + "%") as `${number}%`,
                  backgroundColor:
                    ratio > 1
                      ? colors.statusDanger
                      : ratio >= x.threshold / 100
                        ? colors.statusWarning
                        : x.category === "All"
                          ? colors.brandPrimary
                          : colorForCategory(x.category),
                  borderRadius: 8,
                }}
              />
            </View>
            <Section
              title={
                Math.round(ratio * 100) +
                "% used" +
                (ratio >= x.threshold / 100 ? " · Limit warning" : "")
              }
              action="Remove"
              onPress={() =>
                save({ ...b, budgets: b.budgets.filter((y) => x !== y) })
              }
            />
          </View>
        );
      })}
      <Section title="Set or update a budget" />
      <StepHeader step={bStep} titles={["Period & category", "Limit & warning"]} />
      {bStep === 0 && (
        <>
          <Select
            label="Period"
            options={["Day", "Week", "Month"]}
            value={period}
            set={P}
          />
          <Pick options={["All", ...b.categories]} value={category} set={C} />
          <Button
            icon={ChevronRight}
            title="Continue"
            onPress={() => setBStep(1)}
          />
        </>
      )}
      {bStep === 1 && (
        <>
      <Button
        light
        icon={ArrowLeft}
        title="Back to period & category"
        onPress={() => setBStep(0)}
      />
      <Field
        label="Limit in GHS"
        placeholder="e.g. 600"
        icon={Target}
        numeric
        value={limit}
        set={L}
      />
      <Field
        label="Warn at (%)"
        placeholder="80 = warn at 80% of the limit"
        icon={Percent}
        numeric
        value={warning}
        set={W}
      />
      {error}
      <Button
        icon={Target}
        title="Save budget"
        onPress={() =>
          run(() => {
            if (!(+warning > 0 && +warning <= 100))
              throw Error("Use a threshold between 1 and 100.");
            save({
              ...b,
              budgets: [
                {
                  period,
                  category,
                  limit: positive(limit),
                  threshold: +warning,
                },
                ...others,
              ],
            });
            L("");
            setBStep(0);
          })
        }
      />
        </>
      )}
    </>
  );
}
function expense(
  b: Book,
  key: string,
  wallet: string,
  amount: number,
  category: string,
  note: string,
) {
  return post(b, {
    id: key,
    amount,
    category,
    note,
    wallet,
    kind: "Expense",
    created: Date.now(),
    date: iso(),
    fee: 0,
    to: "",
    labels: "",
  });
}
export function Shopping() {
  const { b, save, show } = useBook(),
    { error, run } = useAction();
  const [name, N] = useState(""),
    [qty, Q] = useState("1"),
    [price, P] = useState(""),
    [wallet, W] = useState(active(b)[0].id),
    [costs, C] = useState<Record<string, string>>({});
  const ready = b.items.filter((x) => !x.paid && costs[x.id]);
  const estimate = b.items.reduce((n, x) => n + x.quantity * x.estimate, 0),
    spent = b.items.reduce((n, x) => n + x.actual, 0);
  function checkout() {
    if (!ready.length)
      throw Error("Enter the total cost for each purchased item.");
    const key = "trip-" + id();
    const next = expense(
      b,
      key,
      wallet,
      ready.reduce((s, x) => s + positive(costs[x.id]), 0),
      "Shopping",
      ready.map((x) => x.name).join(", "),
    );
    save({
      ...next,
      items: b.items.map((x) =>
        ready.includes(x)
          ? { ...x, actual: positive(costs[x.id]), paid: key }
          : x,
      ),
    });
    C({});
  }
  return (
    <>
      <Row title="Estimated" right={show(estimate)} />
      <Row title="Purchased" right={show(spent)} />
      <Row
        title="Savings on purchased items"
        right={show(
          b.items
            .filter((x) => x.paid)
            .reduce((n, x) => n + x.quantity * x.estimate, 0) - spent,
        )}
      />
      {b.items.map((x) => (
        <View key={x.id} style={s.card}>
          <Row
            title={x.quantity + " × " + x.name}
            sub={"Expected " + show(x.quantity * x.estimate)}
            right={x.paid ? show(x.actual) : undefined}
            onPress={x.paid ? () => go("Add", { edit: x.paid! }) : undefined}
          />
          {!x.paid && (
            <>
              <Field
                label="Actual total if purchased"
                placeholder="What you actually paid"
                icon={ShoppingBasket}
                value={costs[x.id] || ""}
                numeric
                set={(v) => C({ ...costs, [x.id]: v })}
              />
              <Button
                light
                title="Remove"
                onPress={() =>
                  save({ ...b, items: b.items.filter((y) => y !== x) })
                }
              />
            </>
          )}
        </View>
      ))}
      {error}
      {!!b.items.length && (
        <>
          <WalletPick value={wallet} set={W} />
          <Button
            icon={ShoppingBasket}
            title={"Confirm purchases (" + ready.length + ")"}
            onPress={() => run(checkout)}
          />
          <Button
            light
            title="Save as weekly template"
            onPress={() =>
              save({
                ...b,
                template: b.items.map((x) => ({
                  ...x,
                  paid: undefined,
                  actual: 0,
                })),
              })
            }
          />
        </>
      )}
      {!!b.template.length && (
        <Button
          light
          title="Append weekly template"
          onPress={() =>
            save({
              ...b,
              items: [
                ...b.items,
                ...b.template.map((x) => ({ ...x, id: id() })),
              ],
            })
          }
        />
      )}
      <Section title="Add an item" />
      <Field
        label="Item"
        placeholder="e.g. Bag of rice"
        icon={Package}
        value={name}
        set={N}
      />
      <Field
        label="Quantity"
        placeholder="1"
        icon={Hash}
        numeric
        value={qty}
        set={Q}
      />
      <Field
        label="Expected unit price"
        placeholder="e.g. 45.00"
        icon={Tag}
        numeric
        value={price}
        set={P}
      />
      <Button
        icon={Plus}
        title="Add item"
        onPress={() =>
          run(() => {
            if (
              !name.trim() ||
              !Number.isInteger(+qty) ||
              +qty < 1 ||
              +qty > 1000
            )
              throw Error("Enter an item and quantity from 1 to 1,000.");
            save({
              ...b,
              items: [
                ...b.items,
                {
                  id: id(),
                  name,
                  quantity: +qty,
                  estimate: money(price),
                  actual: 0,
                },
              ],
            });
            N("");
            Q("1");
            P("");
          })
        }
      />
    </>
  );
}
export function Subscriptions() {
  const [editing, edit] = useState("");

  const { b, save, show } = useBook(),
    { run, error } = useAction();
  const [name, N] = useState(""),
    [price, P] = useState(""),
    [date, D] = useState(iso()),
    [cycle, Y] = useState("Monthly"),
    [wallet, W] = useState(active(b)[0].id),
    [category, C] = useState("Life and Entertainment");
  return (
    <>
      <Section title="Upcoming renewals" />
      {!b.subs.length && (
        <Text style={s.sub}>
          Add a recurring bill to see when it’s due. Confirm each payment to
          record it.
        </Text>
      )}
      {error}
      {[...b.subs]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((x) => {
          function renew(pay: boolean) {
            run(() => {
              const next = pay
                ? expense(
                    b,
                    x.id + x.date,
                    x.wallet,
                    x.amount,
                    x.category,
                    x.name,
                  )
                : b;
              save({
                ...next,
                subs: b.subs.map((y) =>
                  y === x ? { ...y, date: advance(y.date, y.cycle) } : y,
                ),
              });
            });
          }
          return (
            <View key={x.id} style={s.card}>
              <Row
                title={x.name}
                sub={
                  (x.date <= iso() ? "Due · " : "") + x.date + " · " + x.cycle
                }
                right={show(x.amount)}
              />
              {x.prices?.map((v, i) => (
                <Text style={s.sub} key={i}>
                  {v.date} · {show(v.amount)}
                </Text>
              ))}
              <Button
                light
                title="Edit subscription"
                onPress={() => {
                  edit(x.id);
                  N(x.name);
                  P(String(x.amount / 100));
                  D(x.date);
                  Y(x.cycle);
                  W(x.wallet);
                  C(x.category);
                }}
              />
              <Button icon={Check} title="Confirm paid" onPress={() => renew(true)} />
              <Button light icon={ChevronRight} title="Skip renewal" onPress={() => renew(false)} />
              <Button
                light
                title="Cancel subscription"
                onPress={() =>
                  save({ ...b, subs: b.subs.filter((y) => x !== y) })
                }
              />
            </View>
          );
        })}
      <Section title={editing ? "Update subscription" : "New subscription"} />
      <Field
        label="Name"
        placeholder="e.g. Streaming subscription"
        icon={Repeat}
        value={name}
        set={N}
      />
      <Field
        label="Amount"
        placeholder="e.g. 60.00"
        icon={Banknote}
        numeric
        value={price}
        set={P}
      />
      <DateField label="Renewal date" value={date} set={D} />
      <Pick options={["Weekly", "Monthly", "Yearly"]} value={cycle} set={Y} />
      <WalletPick value={wallet} set={W} />
      <Pick options={b.categories} value={category} set={C} />
      <Button
        icon={Repeat}
        title="Save subscription"
        onPress={() =>
          run(() => {
            if (!valid(date) || !name.trim())
              throw Error("Check the name and date.");
            const previous = b.subs.find((x) => x.id === editing);
            const prices = previous?.prices || [];
            save({
              ...b,
              subs: [
                ...b.subs.filter((x) => x.id !== editing),
                {
                  id: editing || id(),
                  prices:
                    previous && previous.amount !== positive(price)
                      ? [...prices, { date: iso(), amount: previous.amount }]
                      : prices,
                  name,
                  wallet,
                  cycle,
                  date,
                  category,
                  amount: positive(price),
                },
              ],
            });
            edit("");
            N("");
            P("");
          })
        }
      />
    </>
  );
}
