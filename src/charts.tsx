import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { PieChart } from "react-native-gifted-charts";
import { ChartPie } from "lucide-react-native";
import { useBook } from "./context";
import {
  colorForCategory,
  colors,
  EmptyState,
  s,
} from "./ui";

export type DonutSlice = { label: string; value: number; color: string };

function Donut({
  data,
  centerTop,
  centerBottom,
  centerColor,
  onSelect,
  empty,
}: {
  data: DonutSlice[];
  centerTop: string;
  centerBottom: string;
  centerColor: string;
  onSelect?: (slice: DonutSlice) => void;
  empty?: ReactNode;
}) {
  const { show } = useBook();
  const [focused, setFocused] = useState(-1);
  const total = data.reduce((n, x) => n + x.value, 0);
  if (!total)
    return (
      <>
        {empty ?? (
          <EmptyState
            variant="plain"
            compact
            icon={ChartPie}
            title="No records in this period yet"
            description="Add a record to see this chart."
          />
        )}
      </>
    );
  const pct = (v: number) => Math.round((v * 100) / total) + "%";
  const active = focused >= 0 ? data[focused] : undefined;
  return (
    <View style={{ gap: 14 }}>
      <View style={{ alignItems: "center" }}>
        <PieChart
          data={data.map((x) => ({ value: x.value / 100, color: x.color }))}
          donut
          radius={84}
          innerRadius={56}
          strokeWidth={2}
          strokeColor="white"
          focusOnPress
          toggleFocusOnPress
          onPress={(_item: unknown, index: number) => {
            setFocused(index);
            if (onSelect) onSelect(data[index]);
          }}
          centerLabelComponent={() => (
            <View style={{ alignItems: "center", paddingHorizontal: 8 }}>
              <Text
                numberOfLines={1}
                style={{
                  color: active ? colors.textPrimary : centerColor,
                  fontWeight: "800",
                  fontSize: 15,
                }}
              >
                {active ? show(active.value) : centerTop}
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 11 }}>
                {active ? active.label + " · " + pct(active.value) : centerBottom}
              </Text>
            </View>
          )}
        />
      </View>
      <View style={{ gap: 4 }}>
        {data.map((x, i) => (
          <Pressable
            key={x.label}
            accessibilityRole="button"
            accessibilityLabel={x.label}
            onPress={() => {
              setFocused(i);
              if (onSelect) onSelect(x);
            }}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 9,
              paddingVertical: 7,
              paddingHorizontal: 8,
              borderRadius: 10,
              backgroundColor: i === focused ? colors.surfaceSunken : "transparent",
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <View
              style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: x.color }}
            />
            <Text style={{ flex: 1, color: colors.textPrimary, fontWeight: "600" }}>
              {x.label}
            </Text>
            <Text style={{ color: colors.textSecondary }}>{pct(x.value)}</Text>
            <Text style={[s.bold, { fontSize: 14 }]}>{show(x.value)}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** Income vs spending donut; centre shows net cash flow. */
export function FlowDonut({
  income,
  expenses,
  onIncome,
  onExpense,
  empty,
}: {
  income: number;
  expenses: number;
  onIncome?: () => void;
  onExpense?: () => void;
  empty?: ReactNode;
}) {
  const { show } = useBook();
  const data: DonutSlice[] = [
    ...(income > 0
      ? [{ label: "Income", value: income, color: colors.financeIncome }]
      : []),
    ...(expenses > 0
      ? [{ label: "Spending", value: expenses, color: colors.financeExpense }]
      : []),
  ];
  const net = income - expenses;
  return (
    <View style={s.card}>
      <Donut
        data={data}
        centerTop={show(net)}
        centerBottom="Net cash flow"
        centerColor={net < 0 ? colors.financeExpense : colors.financeIncome}
        onSelect={(slice) =>
          slice.label === "Income" ? onIncome?.() : onExpense?.()
        }
        empty={
          empty ?? (
            <EmptyState
              variant="plain"
              compact
              icon={ChartPie}
              title="No activity in this period"
              description="Add a record to see income and spending here."
            />
          )
        }
      />
    </View>
  );
}

/** Category shares: top five plus Other; centre shows total spending. */
export function CategoryDonut({
  items,
  onSelect,
  empty,
}: {
  items: { name: string; value: number }[];
  onSelect?: (name: string) => void;
  empty?: ReactNode;
}) {
  const { show } = useBook();
  const sorted = items.filter((x) => x.value > 0).sort((a, b) => b.value - a.value);
  const top = sorted.slice(0, 5);
  const rest = sorted.slice(5).reduce((n, x) => n + x.value, 0);
  const data: DonutSlice[] = [
    ...top.map((x) => ({
      label: x.name,
      value: x.value,
      color: colorForCategory(x.name),
    })),
    ...(rest > 0
      ? [{ label: "Other", value: rest, color: colorForCategory("Other") }]
      : []),
  ];
  const total = sorted.reduce((n, x) => n + x.value, 0);
  return (
    <View style={s.card}>
      <Donut
        data={data}
        centerTop={show(total)}
        centerBottom="Total spending"
        centerColor={colors.textPrimary}
        onSelect={(slice) => onSelect?.(slice.label)}
        empty={
          empty ?? (
            <EmptyState
              variant="plain"
              compact
              icon={ChartPie}
              title="No spending in this period"
              description="Only expenses and transfer fees count as spending."
            />
          )
        }
      />
    </View>
  );
}
