import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  Modal,
  Animated,
  Easing,
  AccessibilityInfo,
  Image,
  ScrollView,
  Platform,
  StyleSheet,
} from "react-native";
import { router } from "expo-router";
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  type LucideIcon,
} from "lucide-react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { format, type Wallet } from "./ledger";

/** Semantic design tokens. Components should reference meaning, not hues. */
export const colors = {
  background: "#F8F8FC",
  surface: "#FFFFFF",
  surfaceSunken: "#EFEDFB",
  surfaceBrand: "#2A187B",
  textPrimary: "#191632",
  textSecondary: "#706E84",
  textOnBrand: "#FFFFFF",
  border: "#E9E8F1",
  borderStrong: "#DCD9EA",
  brandPrimary: "#2A187B",
  brandAccent: "#71F1C9",
  financeIncome: "#0B7A55",
  financeExpense: "#C0392B",
  financeTransfer: "#2A5BD7",
  financeFee: "#B7791F",
  statusWarning: "#B7791F",
  statusDanger: "#C0392B",
  statusSuccess: "#0B7A55",
  statusInfo: "#2A5BD7",
} as const;
/** Legacy aliases kept for existing screens; prefer `colors.*` in new code. */
export const purple = colors.brandPrimary,
  mint = colors.brandAccent,
  ink = colors.textPrimary,
  muted = colors.textSecondary,
  pale = colors.surfaceSunken,
  paper = colors.background,
  line = colors.border;
/**
 * Deliberate colour grading per category — one base hue each, used for the
 * picker dot, donut slice, list icon tint, report dot and budget bar.
 * Keys must match `initial()` in ledger.ts plus the income sources.
 */
export const categoryColors: Record<string, string> = {
  "Food and Drinks": "#E8590C",
  Transportation: "#1C7ED6",
  Shopping: "#D6336C",
  "Housing/Family": "#0CA678",
  Vehicles: "#F08C00",
  "Life and Entertainment": "#7048E8",
  "Communications/PC": "#1098AD",
  Work: "#5C7CFA",
  "Financial Charges": "#868E96",
  Other: "#ADB5BD",
  Salary: "#0B7A55",
  Freelance: "#1971C2",
  Business: "#7048E8",
  Interest: "#0CA678",
  Gifts: "#D6336C",
};
/** Fallback palette for user-added categories. */
export const chartColors = [
  "#2A187B",
  "#0B7A55",
  "#2A5BD7",
  "#E08A00",
  "#C0392B",
  "#7C3AED",
  "#0E9594",
  "#DB2777",
  "#E8590C",
  "#1C7ED6",
  "#D6336C",
  "#7048E8",
];
export function colorForCategory(name: string) {
  const base = name.split(" / ")[0];
  if (categoryColors[base]) return categoryColors[base];
  let h = 0;
  for (const ch of base) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return chartColors[h % chartColors.length];
}
/** Soft background tint of a category colour, for icon/chip fills. */
export function categoryTint(name: string) {
  return colorForCategory(name) + "1F";
}
/** [base, lighter] pair for gradients keyed to a category. */
export function categoryGradient(name: string): [string, string] {
  const c = colorForCategory(name);
  const n = parseInt(c.slice(1), 16);
  const mix = (v: number) => Math.round(v + (255 - v) * 0.35);
  const light =
    "#" +
    [mix((n >> 16) & 255), mix((n >> 8) & 255), mix(n & 255)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("");
  return [c, light];
}
/** Brand accent gradient stops for a wallet card, keyed by provider name. */
export function walletAccent(
  w: Pick<Wallet, "name" | "green">,
): [string, string] {
  const n = w.name.toLowerCase();
  if (n.includes("mtn")) return ["#F5B301", "#D98E00"];
  if (n.includes("telecel")) return ["#D92632", "#A3151F"];
  if (n.includes("airteltigo")) return ["#1B4F9C", "#2A5BD7"];
  if (w.green) return ["#0B7A55", "#71F1C9"];
  return ["#2A187B", "#4B2FBF"];
}
export const logo = require("../assets/pocket.png");
export const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  card: { backgroundColor: "white", padding: 18, borderRadius: 22, gap: 12 },
  title: { fontSize: 24, fontWeight: "800", color: ink, letterSpacing: -0.7 },
  bold: { fontSize: 16, fontWeight: "700", color: ink },
  sub: { fontSize: 14, lineHeight: 21, color: muted },
  hero: {
    backgroundColor: purple,
    borderRadius: 26,
    padding: 22,
    gap: 14,
    overflow: "hidden",
  },
  input: {
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: "#DCD9EA",
    borderRadius: 14,
    fontSize: 16,
    backgroundColor: "white",
    color: ink,
    minHeight: 50,
  },
});
export function go(path: string, params: Record<string, string> = {}) {
  router.push({ pathname: ("/" + path) as any, params });
}
export function Fade({
  children,
  duration = 260,
}: {
  children: React.ReactNode;
  duration?: number;
}) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) =>
      Animated.timing(v, {
        toValue: 1,
        duration: reduced ? 0 : duration,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: Platform.OS !== "web",
      }).start(),
    );
  }, [duration, v]);
  return (
    <Animated.View
      style={{
        gap: 16,
        opacity: v,
        transform: [
          {
            translateY: v.interpolate({
              inputRange: [0, 1],
              outputRange: [10, 0],
            }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}
export function Brand() {
  return (
    <View style={{ alignItems: "center", gap: 10 }}>
      <Image
        source={logo}
        style={{ width: 106, height: 106, borderRadius: 30 }}
      />
      <Text
        style={{
          color: "white",
          fontSize: 32,
          fontWeight: "800",
          letterSpacing: -1,
        }}
      >
        PocketLedger
      </Text>
      <Text style={{ color: mint }}>Developed by EnochMK</Text>
    </View>
  );
}
export function Button({
  title,
  onPress,
  light = false,
  icon: Icon,
}: {
  title: string;
  onPress: () => void;
  light?: boolean;
  icon?: LucideIcon;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        opacity: pressed ? 0.65 : 1,
        padding: 16,
        backgroundColor: light ? pale : purple,
        borderRadius: 16,
        alignItems: "center",
      })}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        {!!Icon && <Icon color={light ? purple : "white"} size={18} />}
        <Text style={[s.bold, { color: light ? purple : "white" }]}>
          {title}
        </Text>
      </View>
    </Pressable>
  );
}
/** Progress segments + label for multi-step flows. */
export function StepHeader({
  step,
  titles,
}: {
  step: number;
  titles: string[];
}) {
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: "row", gap: 6 }}>
        {titles.map((x, i) => (
          <View
            key={x}
            style={{
              flex: 1,
              height: 6,
              borderRadius: 3,
              backgroundColor: i <= step ? purple : pale,
            }}
          />
        ))}
      </View>
      <Text style={s.sub}>
        Step {step + 1} of {titles.length} · {titles[step]}
      </Text>
    </View>
  );
}
/** Dropdown selector replacing inline pills for short option lists. */
export function Select({
  label,
  options,
  value,
  set,
  icon: Icon = CalendarDays,
}: {
  label?: string;
  options: string[];
  value: string;
  set: (v: string) => void;
  icon?: LucideIcon;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      {!!label && <Text style={s.sub}>{label}</Text>}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label ? label + ": " + value : value}
        onPress={() => setOpen(true)}
        style={[s.input, s.row, { justifyContent: "space-between" }]}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
          <Icon color={purple} size={19} />
          <Text style={{ color: ink, fontSize: 16, fontWeight: "600" }}>
            {value}
          </Text>
        </View>
        <ChevronDown color={purple} size={19} />
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          accessibilityLabel="Close selector"
          onPress={() => setOpen(false)}
          style={{
            flex: 1,
            backgroundColor: "#19163266",
            justifyContent: "flex-end",
            padding: 16,
            paddingBottom: 32,
          }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              backgroundColor: "white",
              borderRadius: 24,
              padding: 10,
              gap: 2,
            }}
          >
            {!!label && (
              <Text style={[s.bold, { padding: 10, paddingBottom: 4 }]}>
                {label}
              </Text>
            )}
            {options.map((x) => (
              <Pressable
                key={x}
                accessibilityRole="radio"
                accessibilityState={{ selected: x === value }}
                onPress={() => {
                  set(x);
                  setOpen(false);
                }}
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: 14,
                  borderRadius: 16,
                  backgroundColor: x === value ? pale : "transparent",
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: x === value ? "800" : "600",
                    color: x === value ? purple : ink,
                  }}
                >
                  {x}
                </Text>
                {x === value && <Check color={purple} size={19} />}
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
export function Field({
  label,
  value,
  set,
  numeric = false,
  placeholder,
  multi = false,
  icon: Icon,
}: {
  label: string;
  value: string;
  set: (v: string) => void;
  numeric?: boolean;
  placeholder?: string;
  multi?: boolean;
  icon?: LucideIcon;
}) {
  const hint =
    placeholder ??
    "Enter " + label.replace(/\s*\(.+\)$/, "").toLowerCase();
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.sub}>{label}</Text>
      <View
        style={[
          s.input,
          {
            flexDirection: "row",
            alignItems: multi ? "flex-start" : "center",
            gap: 10,
            paddingVertical: multi ? 13 : 0,
          },
          multi && { height: 105 },
        ]}
      >
        {!!Icon && (
          <Icon color={purple} size={19} style={{ marginTop: multi ? 2 : 0 }} />
        )}
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={set}
          placeholder={hint}
          placeholderTextColor={muted}
          keyboardType={numeric ? "decimal-pad" : "default"}
          multiline={multi}
          style={{ flex: 1, fontSize: 16, color: ink, paddingVertical: 0 }}
        />
      </View>
    </View>
  );
}
export function Pick({
  options,
  value,
  set,
}: {
  options: string[];
  value: string;
  set: (v: string) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 7 }}
    >
      {options.map((x) => (
        <Pressable
          key={x}
          onPress={() => set(x)}
          style={{
            paddingHorizontal: 15,
            paddingVertical: 12,
            borderRadius: 14,
            backgroundColor: value === x ? purple : pale,
          }}
        >
          <Text
            style={{ color: value === x ? "white" : purple, fontWeight: "600" }}
          >
            {x}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
function parseDate(value: string) {
  const d = new Date(value + "T12:00:00");
  return Number.isFinite(d.getTime()) ? d : new Date();
}
function toISODate(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function prettyDate(value: string) {
  if (!value) return "Any date";
  const d = parseDate(value);
  return Number.isFinite(d.getTime()) && value.length === 10
    ? d.toLocaleDateString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : value;
}
/** Calendar date field. Stores YYYY-MM-DD; renders a native picker on mobile. */
export function DateField({
  label,
  value,
  set,
  maximum,
  minimum,
  allowEmpty = false,
}: {
  label: string;
  value: string;
  set: (v: string) => void;
  maximum?: string;
  minimum?: string;
  allowEmpty?: boolean;
}) {
  const [open, setOpen] = useState(false);
  if (Platform.OS === "web") {
    return (
      <Field
        label={label}
        value={value}
        set={set}
        placeholder="YYYY-MM-DD"
        icon={CalendarDays}
      />
    );
  }
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.sub}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => setOpen(true)}
        style={[s.input, s.row, { justifyContent: "space-between" }]}
      >
        <Text style={{ color: value ? ink : muted, fontSize: 16 }}>
          {prettyDate(value)}
        </Text>
        <CalendarDays color={purple} size={20} />
      </Pressable>
      {allowEmpty && !!value && (
        <Pressable hitSlop={8} onPress={() => set("")}>
          <Text style={{ color: purple, fontWeight: "600" }}>Clear date</Text>
        </Pressable>
      )}
      {open &&
        (Platform.OS === "ios" ? (
          <View
            style={{
              backgroundColor: "white",
              borderRadius: 16,
              borderWidth: 1,
              borderColor: colors.border,
              padding: 8,
            }}
          >
            <DateTimePicker
              mode="date"
              display="spinner"
              value={parseDate(value)}
              maximumDate={maximum ? parseDate(maximum) : undefined}
              minimumDate={minimum ? parseDate(minimum) : undefined}
              onChange={(_, d) => d && set(toISODate(d))}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => setOpen(false)}
              style={{
                alignSelf: "flex-end",
                paddingHorizontal: 16,
                paddingVertical: 10,
                backgroundColor: purple,
                borderRadius: 12,
              }}
            >
              <Text style={{ color: "white", fontWeight: "700" }}>Done</Text>
            </Pressable>
          </View>
        ) : (
          <DateTimePicker
            mode="date"
            value={parseDate(value)}
            maximumDate={maximum ? parseDate(maximum) : undefined}
            minimumDate={minimum ? parseDate(minimum) : undefined}
            onChange={(_, d) => {
              setOpen(false);
              if (d) set(toISODate(d));
            }}
          />
        ))}
    </View>
  );
}
/** Equal-width segmented selector with a sliding selected pill. */
export function Segmented({
  options,
  value,
  set,
}: {
  options: string[];
  value: string;
  set: (v: string) => void;
}) {
  return (
    <View
      accessibilityRole="radiogroup"
      style={{
        flexDirection: "row",
        backgroundColor: pale,
        borderRadius: 16,
        padding: 4,
        gap: 4,
      }}
    >
      {options.map((x) => {
        const selected = value === x;
        return (
          <Pressable
            key={x}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => set(x)}
            style={{
              flex: 1,
              paddingVertical: 11,
              borderRadius: 12,
              backgroundColor: selected ? purple : "transparent",
              alignItems: "center",
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                color: selected ? "white" : purple,
                fontWeight: "700",
                fontSize: 14,
              }}
            >
              {x}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
/** Balance that counts between values instead of snapping. */
export function AnimatedAmount({
  value,
  style,
}: {
  value: number;
  style?: React.ComponentProps<typeof Text>["style"];
}) {
  const [v] = useState(() => new Animated.Value(value));
  const [text, setText] = useState(format(value));
  const prev = React.useRef(value);
  useEffect(() => {
    const from = prev.current;
    prev.current = value;
    if (from === value) {
      setText(format(value));
      return;
    }
    const sub = v.addListener(({ value: cur }) =>
      setText(format(Math.round(cur))),
    );
    v.setValue(from);
    const anim = Animated.timing(v, {
      toValue: value,
      duration: 550,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    });
    anim.start();
    return () => {
      v.removeListener(sub);
      anim.stop();
    };
  }, [value, v]);
  return <Text style={style}>{text}</Text>;
}
export function Row({
  icon: Icon,
  title,
  sub,
  right,
  onPress,
  green = false,
  tint,
  dot,
}: {
  icon?: LucideIcon;
  title: string;
  sub?: string;
  right?: string;
  onPress?: () => void;
  green?: boolean;
  /** Category colour: tints the icon tile and colours the icon. */
  tint?: string;
  /** Category colour dot shown before the title. */
  dot?: string;
}) {
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        s.row,
        { opacity: pressed ? 0.55 : 1, minHeight: 54 },
      ]}
    >
      {!!dot && (
        <View
          style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: dot }}
        />
      )}
      {Icon && (
        <View
          style={{
            backgroundColor: tint ? tint + "1F" : green ? "#D4FAEE" : pale,
            padding: 11,
            borderRadius: 15,
          }}
        >
          <Icon color={tint || purple} size={21} />
        </View>
      )}
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={s.bold}>{title}</Text>
        {!!sub && <Text style={s.sub}>{sub}</Text>}
      </View>
      {right ? (
        <Text
          style={[s.bold, { color: green ? colors.financeIncome : ink }]}
        >
          {right}
        </Text>
      ) : onPress ? (
        <ChevronRight color={muted} size={18} />
      ) : null}
    </Pressable>
  );
}
export function Section({
  title,
  action,
  onPress,
}: {
  title: string;
  action?: string;
  onPress?: () => void;
}) {
  return (
    <View style={[s.row, { marginTop: 6 }]}>
      <Text style={[s.bold, { flex: 1, fontSize: 19 }]}>{title}</Text>
      {action && (
        <Pressable hitSlop={10} onPress={onPress}>
          <Text style={{ color: purple, fontWeight: "700" }}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}
export function useAction() {
  const [message, set] = useState("");
  return {
    error: message ? (
      <Text accessibilityRole="alert" style={s.bold}>
        {message}
      </Text>
    ) : null,
    run: (f: () => void) => {
      try {
        set("");
        f();
      } catch (e) {
        set((e as Error).message);
      }
    },
  };
}
