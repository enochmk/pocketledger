import React, { useEffect, useRef, useState } from "react";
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
  type TextInputInstance,
} from "react-native";
import { router } from "expo-router";
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Plus,
  type LucideIcon,
} from "lucide-react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { LinearGradient } from "expo-linear-gradient";
import { format, type Wallet, type WalletColor } from "./ledger";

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
/** Wallet colour palette; each option doubles as a gradient preview indicator. */
export const walletColorOptions: {
  key: WalletColor;
  label: string;
  colors: [string, string];
}[] = [
  { key: "indigo", label: "Indigo", colors: ["#2A187B", "#4B2FBF"] },
  { key: "emerald", label: "Emerald", colors: ["#0B7A55", "#71F1C9"] },
  { key: "ocean", label: "Ocean", colors: ["#1B4F9C", "#2A5BD7"] },
  { key: "amber", label: "Amber", colors: ["#F5B301", "#D98E00"] },
  { key: "crimson", label: "Crimson", colors: ["#D92632", "#A3151F"] },
  { key: "violet", label: "Violet", colors: ["#5F3DC4", "#845EF7"] },
  { key: "rose", label: "Rose", colors: ["#A61E4D", "#E64980"] },
  { key: "teal", label: "Teal", colors: ["#0B7285", "#22B8CF"] },
];
/** Gradient stops for a wallet card, from its selected colour. */
export function walletAccent(
  w: Pick<Wallet, "color"> & { name?: string; green?: boolean },
): [string, string] {
  const selected = walletColorOptions.find((c) => c.key === w.color);
  if (selected) return selected.colors;
  const n = (w.name ?? "").toLowerCase();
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
    </View>
  );
}
export function Button({
  title,
  description,
  onPress,
  light = false,
  danger = false,
  icon: Icon,
}: {
  title: string;
  description?: string;
  onPress: () => void;
  light?: boolean;
  danger?: boolean;
  icon?: LucideIcon;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={description}
      onPress={onPress}
      style={({ pressed }) => ({
        opacity: pressed ? 0.65 : 1,
        padding: 16,
        backgroundColor: light ? pale : danger ? colors.statusDanger : purple,
        borderRadius: 16,
        alignItems: "center",
        gap: description ? 4 : 0,
      })}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        {!!Icon && <Icon color={light ? purple : "white"} size={18} />}
        <Text style={[s.bold, { color: light ? purple : "white" }]}>
          {title}
        </Text>
      </View>
      {!!description && (
        <Text
          style={{
            color: light ? muted : "#FFFFFFCC",
            fontSize: 13,
            lineHeight: 18,
            textAlign: "center",
          }}
        >
          {description}
        </Text>
      )}
    </Pressable>
  );
}
/** Friendly placeholder for screens and cards with nothing to show yet. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  actionIcon: ActionIcon = Plus,
  variant = "card",
  compact = false,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionIcon?: LucideIcon;
  variant?: "card" | "plain";
  compact?: boolean;
}) {
  const content = (
    <>
      <View
        style={{
          width: compact ? 64 : 84,
          height: compact ? 64 : 84,
          borderRadius: compact ? 32 : 42,
          backgroundColor: colors.surfaceSunken,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            width: compact ? 44 : 58,
            height: compact ? 44 : 58,
            borderRadius: compact ? 22 : 29,
            backgroundColor: colors.surface,
            alignItems: "center",
            justifyContent: "center",
            shadowColor: colors.brandPrimary,
            shadowOpacity: 0.14,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 4 },
            elevation: 3,
          }}
        >
          <Icon
            color={colors.brandPrimary}
            size={compact ? 21 : 27}
            strokeWidth={2.1}
          />
        </View>
        <View
          style={{
            position: "absolute",
            top: compact ? 8 : 11,
            right: compact ? 8 : 11,
            width: compact ? 9 : 12,
            height: compact ? 9 : 12,
            borderRadius: compact ? 5 : 6,
            backgroundColor: colors.brandAccent,
            borderWidth: 2,
            borderColor: colors.surfaceSunken,
          }}
        />
      </View>
      <View style={{ alignItems: "center", gap: 5 }}>
        <Text
          accessibilityRole="header"
          style={{
            fontSize: compact ? 16 : 18,
            fontWeight: "800",
            color: colors.textPrimary,
            letterSpacing: -0.3,
            textAlign: "center",
          }}
        >
          {title}
        </Text>
        {!!description && (
          <Text
            style={[
              s.sub,
              { textAlign: "center", maxWidth: compact ? 270 : 310 },
            ]}
          >
            {description}
          </Text>
        )}
      </View>
      {!!actionLabel && !!onAction && (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            backgroundColor: colors.brandPrimary,
            paddingHorizontal: compact ? 18 : 22,
            paddingVertical: compact ? 12 : 14,
            borderRadius: 16,
            marginTop: 2,
            opacity: pressed ? 0.75 : 1,
            shadowColor: colors.brandPrimary,
            shadowOpacity: 0.22,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 5 },
            elevation: 4,
          })}
        >
          <ActionIcon
            color={colors.textOnBrand}
            size={compact ? 16 : 18}
            strokeWidth={2.4}
          />
          <Text
            style={{
              color: colors.textOnBrand,
              fontWeight: "700",
              fontSize: compact ? 14 : 15,
            }}
          >
            {actionLabel}
          </Text>
        </Pressable>
      )}
    </>
  );
  if (variant === "plain")
    return (
      <View
        style={{
          alignItems: "center",
          paddingVertical: compact ? 8 : 14,
          paddingHorizontal: 8,
          gap: compact ? 10 : 14,
        }}
      >
        {content}
      </View>
    );
  return (
    <View
      style={[
        s.card,
        {
          alignItems: "center",
          paddingVertical: compact ? 20 : 28,
          paddingHorizontal: 20,
          gap: compact ? 10 : 14,
        },
      ]}
    >
      {content}
    </View>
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
  inputRef,
}: {
  label: string;
  value: string;
  set: (v: string) => void;
  numeric?: boolean;
  placeholder?: string;
  multi?: boolean;
  icon?: LucideIcon;
  inputRef?: React.Ref<TextInputInstance>;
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
          ref={inputRef}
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
/** Grid of labelled icon choices with radio semantics. */
export function IconPicker<T extends string>({
  label,
  options,
  value,
  set,
}: {
  label?: string;
  options: { key: T; label: string; Icon: LucideIcon }[];
  value: T;
  set: (v: T) => void;
}) {
  return (
    <View style={{ gap: 8 }}>
      {!!label && <Text style={s.sub}>{label}</Text>}
      <View
        accessibilityRole="radiogroup"
        style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}
      >
        {options.map(({ key, label: name, Icon }) => {
          const selected = key === value;
          return (
            <Pressable
              key={key}
              accessibilityRole="radio"
              accessibilityLabel={name}
              accessibilityState={{ selected }}
              onPress={() => set(key)}
              style={({ pressed }) => ({
                flexBasis: "22%",
                flexGrow: 1,
                minHeight: 68,
                paddingVertical: 10,
                paddingHorizontal: 4,
                borderRadius: 16,
                alignItems: "center",
                justifyContent: "center",
                gap: 5,
                backgroundColor: selected ? purple : pale,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Icon color={selected ? "white" : purple} size={22} />
              <Text
                style={{
                  color: selected ? "white" : purple,
                  fontSize: 11,
                  fontWeight: "600",
                  textAlign: "center",
                }}
              >
                {name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
/** Gradient colour swatches; the ring and check mark show the selection. */
export function ColorPicker<T extends string>({
  label,
  options,
  value,
  set,
}: {
  label?: string;
  options: { key: T; label: string; colors: [string, string] }[];
  value: T;
  set: (v: T) => void;
}) {
  const current = options.find((o) => o.key === value);
  return (
    <View style={{ gap: 8 }}>
      {!!label && (
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Text style={[s.sub, { flex: 1 }]}>{label}</Text>
          {!!current && (
            <Text style={[s.sub, { color: purple, fontWeight: "600" }]}>
              {current.label}
            </Text>
          )}
        </View>
      )}
      <View
        accessibilityRole="radiogroup"
        style={{ flexDirection: "row", flexWrap: "wrap", gap: 5 }}
      >
        {options.map(({ key, label: name, colors }) => {
          const selected = key === value;
          return (
            <Pressable
              key={key}
              accessibilityRole="radio"
              accessibilityLabel={name}
              accessibilityState={{ selected }}
              onPress={() => set(key)}
              hitSlop={3}
              style={({ pressed }) => ({
                width: 42,
                height: 42,
                borderRadius: 21,
                borderWidth: 2,
                borderColor: selected ? purple : "transparent",
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <LinearGradient
                colors={colors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {selected && <Check color="white" size={15} strokeWidth={3} />}
              </LinearGradient>
            </Pressable>
          );
        })}
      </View>
    </View>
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
  label,
  options,
  value,
  set,
}: {
  label?: string;
  options: string[];
  value: string;
  set: (v: string) => void;
}) {
  const gap = 4;
  const index = Math.max(0, options.indexOf(value));
  const [track, setTrack] = useState(0);
  const [anim] = useState(() => new Animated.Value(index));
  const last = useRef(index);
  useEffect(() => {
    if (last.current === index) return;
    last.current = index;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (cancelled) return;
      if (reduced) anim.setValue(index);
      else
        Animated.spring(anim, {
          toValue: index,
          friction: 9,
          tension: 80,
          useNativeDriver: Platform.OS !== "web",
        }).start();
    });
    return () => {
      cancelled = true;
    };
  }, [anim, index]);
  const segment =
    options.length && track
      ? (track - 8 - gap * (options.length - 1)) / options.length
      : 0;
  const step = segment + gap;
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      onLayout={(e) => setTrack(e.nativeEvent.layout.width)}
      style={{
        flexDirection: "row",
        backgroundColor: pale,
        borderRadius: 16,
        padding: 4,
        gap,
      }}
    >
      {segment > 0 && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 4,
            bottom: 4,
            left: 4,
            width: segment,
            borderRadius: 12,
            backgroundColor: purple,
            transform: [
              {
                translateX: anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, step],
                }),
              },
            ],
          }}
        />
      )}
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
/** Slides the whole section horizontally when `value` changes. */
export function Slide({
  value,
  options,
  children,
  style,
}: {
  value: string;
  options?: string[];
  children: React.ReactNode;
  style?: React.ComponentProps<typeof View>["style"];
}) {
  const [width, setWidth] = useState(0);
  const [view, setView] = useState<{
    key: string;
    node: React.ReactNode;
    prev: React.ReactNode | null;
    dir: 1 | -1;
    anim: Animated.Value;
  }>(() => ({
    key: value,
    node: children,
    prev: null,
    dir: 1,
    anim: new Animated.Value(1),
  }));
  if (view.key !== value) {
    const from = options ? options.indexOf(view.key) : -1;
    const to = options ? options.indexOf(value) : -1;
    setView({
      key: value,
      node: children,
      prev: view.node,
      dir: from >= 0 && to >= 0 && to < from ? -1 : 1,
      anim: new Animated.Value(0),
    });
  } else if (view.node !== children) {
    setView({ ...view, node: children });
  }
  const { prev, dir, anim } = view;
  useEffect(() => {
    if (!prev) return;
    const finish = () =>
      setView((v) => (v.anim === anim ? { ...v, prev: null } : v));
    let cancelled = false;
    const animation = Animated.timing(anim, {
      toValue: 1,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
    });
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (cancelled) return;
      if (reduced || !width) finish();
      else animation.start(({ finished }) => finished && finish());
    });
    return () => {
      cancelled = true;
      animation.stop();
    };
  }, [anim, prev, width]);
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[{ gap: 16, overflow: "hidden" }, style]}
    >
      {!!prev && (
        <Animated.View
          key="out"
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            opacity: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.5, 0],
            }),
            transform: [
              {
                translateX: anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -dir * width],
                }),
              },
            ],
          }}
        >
          {prev}
        </Animated.View>
      )}
      <Animated.View
        key="in"
        style={{
          gap: 16,
          opacity: prev
            ? anim.interpolate({
                inputRange: [0, 1],
                outputRange: [0, 1],
              })
            : 1,
          transform: [
            {
              translateX: prev
                ? anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [dir * width, 0],
                  })
                : 0,
            },
          ],
        }}
      >
        {view.node}
      </Animated.View>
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
  actions,
  onAction,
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
  /** Extra screen-reader actions offered on the row. */
  actions?: { name: string; label: string }[];
  onAction?: (name: string) => void;
}) {
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityActions={actions}
      onAccessibilityAction={(event) =>
        onAction?.(event.nativeEvent.actionName)
      }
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
