import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import {
  ChartColumn,
  Eye,
  EyeOff,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronRight,
  ReceiptText,
  WalletCards,
} from "lucide-react-native";
import { useBook, useQuickAdd } from "./context";
import {
  active,
  iso,
  range,
  report,
  shift,
  total,
  valid,
} from "./ledger";
import {
  AnimatedAmount,
  colorForCategory,
  DateField,
  EmptyState,
  go,
  mint,
  pale,
  purple,
  Row,
  s,
  Section,
  Segmented,
  Slide,
  prettyDate,
} from "./ui";
import { CategoryDonut, FlowDonut } from "./charts";
import { List, WalletCard } from "./Records";
import { useLocalSearchParams } from "expo-router";
export function Home() {
  const { b, show, save } = useBook(),
    openAdd = useQuickAdd(),
    [period, P] = useState("Month");
  const { start, end } = range(period),
    { income, expenses } = report(b, start, end);
  const EyeIcon = b.masked ? EyeOff : Eye;
  return (
    <>
      <View style={s.hero}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <View
            key={i}
            style={{
              position: "absolute",
              height: 260,
              width: 200,
              transform: [{ rotate: "38deg" }],
              borderRadius: 90,
              borderWidth: 1,
              borderColor: "#FFFFFF22",
              right: -115 + i * 10,
              top: -100 + i * 4,
            }}
          />
        ))}
        <View style={s.row}>
          <Text style={{ color: "white", fontSize: 15 }}>Total balance</Text>
          <Pressable
            accessibilityLabel="Toggle balances"
            hitSlop={12}
            onPress={() => save({ ...b, masked: !b.masked })}
          >
            <EyeIcon color="white" size={19} />
          </Pressable>
        </View>
        {b.masked ? (
          <Text
            adjustsFontSizeToFit
            numberOfLines={1}
            style={{
              color: "white",
              fontWeight: "800",
              fontSize: 37,
              letterSpacing: -1.3,
            }}
          >
            {show(total(b))}
          </Text>
        ) : (
          <AnimatedAmount
            value={total(b)}
            style={{
              color: "white",
              fontWeight: "800",
              fontSize: 37,
              letterSpacing: -1.3,
            }}
          />
        )}
        <View
          style={[
            s.row,
            { borderTopWidth: 1, borderColor: "#FFFFFF35", paddingTop: 16 },
          ]}
        >
          {[income, expenses].map((v, i) => {
            const Icon = i ? ArrowUpRight : ArrowDownLeft;
            return (
              <Pressable
                key={i}
                style={{ flex: 1, gap: 6 }}
                onPress={() =>
                  go("Records", { start, end, type: i ? "Spending" : "Income" })
                }
              >
                <View style={[s.row, { gap: 5 }]}>
                  <Icon size={17} color={mint} />
                  <Text style={{ color: "white" }}>
                    {i ? "Spent" : "Income"} · {period.toLowerCase()}
                  </Text>
                </View>
                <Text style={[s.bold, { color: mint }]}>{show(v)}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <Section
        title="Spending"
        action="View report"
        onPress={() => go("Reports", { period })}
      />
      <Segmented
        label="Period"
        options={["Day", "Week", "Month"]}
        value={period}
        set={P}
      />
      <Slide value={period} options={["Day", "Week", "Month"]}>
        <FlowDonut
          income={income}
          expenses={expenses}
          onIncome={() => go("Records", { start, end, type: "Income" })}
          onExpense={() => go("Records", { start, end, type: "Spending" })}
        />
        <Trend />
      </Slide>
      <Section
        title="My wallets"
        action="Manage"
        onPress={() => go("Wallets")}
      />
      {active(b).length ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={286}
          decelerationRate="fast"
          contentContainerStyle={{ paddingRight: 4 }}
        >
          {active(b).map((w) => (
            <WalletCard key={w.id} w={w} />
          ))}
        </ScrollView>
      ) : (
        <EmptyState
          icon={WalletCards}
          title="No wallets yet"
          description="Create a wallet to see your balances here."
          actionLabel="New wallet"
          onAction={() => go("Wallet")}
        />
      )}
      <Section
        title="Recent activity"
        action="See all"
        onPress={() => go("Records")}
      />
      <List
        rows={b.records.filter((e) => !e.void)}
        limit={4}
        empty={
          <EmptyState
            icon={ReceiptText}
            title="No activity yet"
            description="Add your first expense, income or transfer to see it here."
            actionLabel="Add your first record"
            onAction={() => openAdd()}
          />
        }
      />
    </>
  );
}
function Trend() {
  const { b, show } = useBook();
  const days = Array.from({ length: 7 }, (_, i) => shift(iso(), i - 6));
  const values = days.map((x) => report(b, x, x).expenses);
  return (
    <View style={s.card}>
      <View style={s.row}>
        <Text style={[s.sub, { flex: 1 }]}>Last 7 days</Text>
        <Text style={s.bold}>{show(values.reduce((a, v) => a + v, 0))}</Text>
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        {days.map((date, i) => (
          <Pressable
            key={date}
            onPress={() =>
              go("Records", { start: date, end: date, type: "Spending" })
            }
            style={{
              alignItems: "center",
              gap: 7,
              flex: 1,
              justifyContent: "flex-end",
            }}
          >
            <View
              style={{
                width: "65%",
                height: Math.max(5, (values[i] * 76) / Math.max(...values, 1)),
                borderRadius: 8,
                backgroundColor: !values[i] ? pale : i === 6 ? mint : purple,
              }}
            />
            <Text style={s.sub}>
              {
                ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][
                  new Date(date).getUTCDay()
                ]
              }
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
export function Reports() {
  const { b, show } = useBook(),
    openAdd = useQuickAdd(),
    params = useLocalSearchParams<{ period: string }>(),
    [p, P] = useState(params.period || "Month"),
    [a, A] = useState(range("Month").start),
    [z, Z] = useState(iso());
  const custom = p === "Custom";
  const controls = (
    <>
      <Segmented
        label="Period"
        options={["Day", "Week", "Month", "Custom"]}
        value={p}
        set={P}
      />
      {custom && (
        <>
          <DateField label="From" value={a} set={A} maximum={iso()} />
          <DateField label="Through" value={z} set={Z} maximum={iso()} minimum={a} />
        </>
      )}
    </>
  );
  if (custom && (!valid(a) || !valid(z) || a > z || z > iso()))
    return (
      <>
        {controls}
        <Text>Check the dates (YYYY-MM-DD).</Text>
      </>
    );
  const { start, end, previous, priorEnd } = custom
    ? {
        start: a,
        end: z,
        previous: shift(a, (Date.parse(a) - Date.parse(z)) / 86400000 - 1),
        priorEnd: shift(a, -1),
      }
    : range(p);
  const r = report(b, start, end),
    before = report(b, previous, priorEnd).expenses,
    diff = r.expenses - before;
  return (
    <>
      {controls}
      <Slide value={p} options={["Day", "Week", "Month", "Custom"]}>
        <Text style={s.bold}>
          {prettyDate(start)} – {prettyDate(end)}
        </Text>
        <View style={s.card}>
          {Object.entries({
            "Opening balance": total(b, shift(start, -1)),
            Income: r.income,
            Spending: r.expenses,
            "Transfer fees": r.charges,
            "Net cash flow": r.net,
            "Daily average": Math.round(
              r.expenses /
                (1 + (Date.parse(end) - Date.parse(start)) / 86400000),
            ),
            "Closing balance": total(b, end),
          }).map(([title, v]) => (
            <Row
              key={title}
              title={title}
              right={show(v)}
              onPress={() =>
                go("Records", {
                  start,
                  end,
                  type: ["Income", "Spending", "Transfer fees"].includes(title)
                    ? title
                    : "All",
                })
              }
            />
          ))}
        </View>
        {r.rows.length === 0 ? (
          <EmptyState
            icon={ChartColumn}
            title="No activity in this period"
            description={
              "There are no records between " +
              prettyDate(start) +
              " and " +
              prettyDate(end) +
              ". Add a record or choose another period."
            }
            actionLabel="Add record"
            onAction={() => openAdd()}
          />
        ) : (
          <>
            <Section title="Spending change" />
            <Row
              title={
                show(diff) +
                (before
                  ? " (" + Math.round((diff * 100) / before) + "%)"
                  : " · No prior spending")
              }
              sub={
                "Compared with " +
                prettyDate(previous) +
                " – " +
                prettyDate(priorEnd)
              }
              icon={ChevronRight}
              onPress={() =>
                go("Records", {
                  start: previous,
                  end: priorEnd,
                  type: "Spending",
                })
              }
            />
            <Section title="By category" />
            <CategoryDonut
              items={b.categories.map((c) => ({
                name: c,
                value: report(b, start, end, c).expenses,
              }))}
              onSelect={(c) =>
                c !== "Other" &&
                go("Records", { start, end, category: c, type: "Spending" })
              }
            />
            {b.categories.map((c) => {
              const n = report(b, start, end, c).expenses;
              return n ? (
                <Row
                  key={c}
                  dot={colorForCategory(c)}
                  title={c}
                  right={show(n)}
                  onPress={() =>
                    go("Records", {
                      start,
                      end,
                      category: c,
                      type: "Spending",
                    })
                  }
                />
              ) : null;
            })}
          </>
        )}
      </Slide>
    </>
  );
}
