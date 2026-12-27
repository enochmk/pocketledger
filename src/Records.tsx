import { useRef, useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import Swipeable, {
  type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import {
  ArrowLeft,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeftRight,
  PiggyBank,
  Plus,
  Scale,
  Search,
  SlidersHorizontal,
  StickyNote,
  Tag,
  Undo2,
  Banknote,
  Briefcase,
  Building2,
  Check,
  ChevronRight,
  Coins,
  Copy,
  CreditCard,
  Landmark,
  Receipt,
  ReceiptText,
  RotateCcw,
  SearchX,
  Smartphone,
  Store,
  Trash2,
  TrendingUp,
  Wallet,
  WalletCards,
  type LucideIcon,
} from "lucide-react-native";
import { useBook, useQuickAdd, type QuickAddRequest } from "./context";
import {
  active,
  balance,
  Entry,
  effect,
  id,
  iso,
  kinds,
  money,
  positive,
  post,
  range,
  removeWallet,
  shift,
  sources,
  spend,
  valid,
  type Wallet as WalletType,
  type WalletColor,
  type WalletIcon,
} from "./ledger";
import { ConfirmDialog } from "./ConfirmDialog";
import {
  AnimatedAmount,
  Button,
  categoryTint,
  ColorPicker,
  colorForCategory,
  colors,
  DateField,
  EmptyState,
  Field,
  go,
  IconPicker,
  pale,
  Pick,
  prettyDate,
  purple,
  Row,
  s,
  Section,
  Segmented,
  StepHeader,
  useAction,
  walletAccent,
  walletColorOptions,
} from "./ui";
export const walletIconOptions: {
  key: WalletIcon;
  label: string;
  Icon: LucideIcon;
}[] = [
  { key: "bank", label: "Bank", Icon: Landmark },
  { key: "cash", label: "Cash", Icon: Banknote },
  { key: "mobile", label: "Mobile money", Icon: Smartphone },
  { key: "wallet", label: "Wallet", Icon: Wallet },
  { key: "card", label: "Card", Icon: CreditCard },
  { key: "savings", label: "Savings", Icon: PiggyBank },
  { key: "coins", label: "Coins", Icon: Coins },
  { key: "business", label: "Business", Icon: Building2 },
  { key: "briefcase", label: "Work", Icon: Briefcase },
  { key: "store", label: "Store", Icon: Store },
  { key: "receipt", label: "Bills", Icon: Receipt },
  { key: "trending", label: "Investment", Icon: TrendingUp },
];
const walletIconMap: Record<WalletIcon, LucideIcon> = {
  bank: Landmark,
  cash: Banknote,
  mobile: Smartphone,
  wallet: Wallet,
  card: CreditCard,
  savings: PiggyBank,
  coins: Coins,
  business: Building2,
  briefcase: Briefcase,
  store: Store,
  receipt: Receipt,
  trending: TrendingUp,
};
function walletType(w: Pick<WalletType, "icon">) {
  return (
    walletIconOptions.find((option) => option.key === w.icon)?.label ?? "Wallet"
  );
}
export function List({
  rows,
  limit,
  wallet,
  history = false,
  empty,
}: {
  rows: Entry[];
  limit?: number;
  wallet?: string;
  history?: boolean;
  empty?: ReactNode;
}) {
  const { b, show } = useBook();
  const name = (key: string) => b.wallets.find((w) => w.id === key)?.name;
  if (!rows.length)
    return (
      <>
        {empty ?? (
          <EmptyState
            icon={ReceiptText}
            title="No records yet"
            description="Records you add will show up here."
          />
        )}
      </>
    );
  return (
    <View style={s.card}>
      {[...rows]
        .sort(
          (a, b) =>
            b.date.localeCompare(a.date) ||
            b.created - a.created ||
            a.id.localeCompare(b.id),
        )
        .slice(0, limit)
        .map((e, i) => {
          const transfer = e.kind === "Transfer",
            n = effect(e, wallet || e.wallet);
          return (
            <Row
              key={e.id + i}
              title={
                (e.void ? "Reversed · " : "") + (e.note || e.category || e.kind)
              }
              icon={
                [
                  ArrowUpRight,
                  ArrowDownLeft,
                  ArrowLeftRight,
                  SlidersHorizontal,
                ][kinds.indexOf(e.kind)]
              }
              sub={
                name(e.wallet) +
                (transfer ? " → " + name(e.to) : "") +
                " · " +
                prettyDate(e.date) +
                (e.fee ? " · Fee " + show(e.fee) : "")
              }
              right={show(transfer && !wallet ? e.amount : n)}
              green={n > 0}
              tint={
                e.void
                  ? undefined
                  : e.kind === "Expense"
                    ? colorForCategory(e.category)
                    : e.kind === "Income"
                      ? colors.financeIncome
                      : e.kind === "Transfer"
                        ? colors.financeTransfer
                        : colors.statusWarning
              }
              onPress={
                history || e.void ? undefined : () => go("Add", { edit: e.id })
              }
            />
          );
        })}
    </View>
  );
}
export function Records() {
  const { b } = useBook(),
    openAdd = useQuickAdd(),
    p = useLocalSearchParams<Record<string, string>>();
  const [q, Q] = useState(""),
    [type, T] = useState(p.type || "All"),
    [w, W] = useState(p.wallet || "All"),
    [c, C] = useState(p.category || "All"),
    [a, A] = useState(p.start || ""),
    [z, Z] = useState(p.end || ""),
    [filters, F] = useState(false);
  const anyRecords = b.records.some((e) => !e.void);
  const filtering = !!(
    q ||
    type !== "All" ||
    w !== "All" ||
    c !== "All" ||
    a ||
    z
  );
  const rows = b.records.filter(
    (e) =>
      !e.void &&
      (!a || e.date >= a) &&
      (!z || e.date <= z) &&
      (type === "All" ||
        type === e.kind ||
        (type === "Spending" && spend(e) > 0) ||
        (type === "Transfer fees" && e.fee)) &&
      (w === "All" || w === e.wallet || w === e.to) &&
      (c === "All" || spend(e, c) > 0) &&
      [e.note, e.labels, e.category, e.kind]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  function clearFilters() {
    Q("");
    T("All");
    W("All");
    C("All");
    A("");
    Z("");
  }
  if (!anyRecords)
    return (
      <EmptyState
        icon={ReceiptText}
        title="No records yet"
        description="Add your first expense, income or transfer to start building your ledger."
        actionLabel="Add your first record"
        onAction={() => openAdd()}
      />
    );
  return (
    <>
      <Field
        label="Search records"
        placeholder="e.g. fuel, groceries or a label"
        icon={Search}
        value={q}
        set={Q}
      />
      <Section
        title={rows.length + " records"}
        action={filters ? "Hide filters" : "Filters"}
        onPress={() => F(!filters)}
      />
      <Text style={s.sub}>
        {[type, c, b.wallets.find((x) => x.id === w)?.name, a, z]
          .filter((x) => x && x !== "All")
          .join(" · ") || "All activity"}
      </Text>
      {filters && (
        <>
          <Pick
            options={["All", ...kinds, "Spending", "Transfer fees"]}
            value={type}
            set={T}
          />
          <Pick
            options={["All", ...b.wallets.map((w) => w.name)]}
            value={b.wallets.find((x) => x.id === w)?.name || "All"}
            set={(n) => W(b.wallets.find((x) => x.name === n)?.id || "All")}
          />
          <Pick options={["All", ...b.categories]} value={c} set={C} />
          <DateField label="From" value={a} set={A} allowEmpty />
          <DateField label="Through" value={z} set={Z} allowEmpty maximum={iso()} minimum={a || undefined} />
        </>
      )}
      {filtering && !!rows.length && (
        <Button
          light
          icon={RotateCcw}
          title="Clear filters"
          onPress={clearFilters}
        />
      )}
      <List
        rows={rows}
        empty={
          <EmptyState
            icon={SearchX}
            title="No matching records"
            description={
              q.trim()
                ? `Nothing matches “${q.trim()}” with the current filters. Try another search or clear the filters.`
                : "No records match the selected filters. Clear them to see all of your activity."
            }
            actionLabel="Clear filters"
            actionIcon={RotateCcw}
            onAction={clearFilters}
          />
        }
      />
    </>
  );
}
export function WalletPick({
  value,
  set,
}: {
  value: string;
  set: (v: string) => void;
}) {
  const { b } = useBook(),
    ws = active(b);
  return (
    <Pick
      options={ws.map((w) => w.name)}
      value={ws.find((w) => w.id === value)?.name || ""}
      set={(n) => set(ws.find((w) => w.name === n)!.id)}
    />
  );
}
export function Add({
  preset,
  onSaved,
  stepped = false,
}: {
  preset?: QuickAddRequest;
  onSaved?: () => void;
  stepped?: boolean;
} = {}) {
  const { b, save } = useBook(),
    params = useLocalSearchParams<Record<string, string>>(),
    old = b.records.find((e) => e.id === (params.edit || params.copy)),
    { run, error } = useAction();
  const [key] = useState(id),
    [kind, K] = useState<string>(
      old?.kind ||
        (params.adjust || preset?.adjust
          ? "Adjustment"
          : preset?.kind || params.kind || "Expense"),
    ),
    [amount, M] = useState(
      old ? String(old.amount / 100) : preset?.amount || params.amount || "",
    ),
    [fee, F] = useState(old?.fee ? String(old.fee / 100) : ""),
    [wallet, W] = useState(
      old?.wallet ||
        preset?.wallet ||
        params.wallet ||
        active(b).find((w) => w.id === b.records[0]?.wallet)?.id ||
        active(b)[0]?.id ||
        "",
    ),
    [to, T] = useState(old?.to || ""),
    [category, C] = useState(old?.category.split(" / ")[0] || b.categories[0]),
    [child, H] = useState(old?.category.split(" / ")[1] || ""),
    [note, N] = useState(old?.note || ""),
    [date, D] = useState(params.edit && old ? old.date : iso()),
    [labels, L] = useState(old?.labels || ""),
    [confirm, R] = useState(false),
    [step, setStep] = useState(0);
  function finish() {
    Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Success,
    ).catch(() => {});
    if (onSaved) onSaved();
    else if (router.canGoBack()) router.back();
    else router.replace("/");
  }
  function submit() {
    const e: Entry = {
      id: params.edit || key,
      created: params.edit && old ? old.created : Date.now(),
      kind: kind as Entry["kind"],
      wallet,
      to: kind === "Transfer" ? to : "",
      amount: kind === "Adjustment" ? money(amount, true) : positive(amount),
      fee: kind === "Transfer" ? money(fee || "0") : 0,
      category:
        kind === "Expense"
          ? [category, child.trim()].filter(Boolean).join(" / ")
          : kind === "Income"
            ? category
            : kind,
      note,
      labels,
      date,
    };
    save(post(b, e, !!params.edit));
    finish();
  }
  if (!active(b).length)
    return (
      <EmptyState
        icon={WalletCards}
        title="Add a wallet first"
        description="Every record belongs to a wallet. Create one to start tracking money."
        actionLabel="New wallet"
        onAction={() => {
          onSaved?.();
          go("Wallet");
        }}
      />
    );
  return (
    <>
      {stepped && (
        <StepHeader
          step={step}
          titles={["Kind, amount & wallet", "Category & details"]}
        />
      )}
      {(!stepped || step === 0) && (
        <>
      <Segmented
        options={[...kinds]}
        value={kind}
        set={(v) => {
          K(v);
          C(v === "Income" ? sources[0] : b.categories[0]);
          H("");
        }}
      />
      <Field
        label="Amount in GHS"
        placeholder="e.g. 25.00"
        icon={Banknote}
        numeric={kind !== "Adjustment"}
        value={amount}
        set={M}
      />
      <Text style={s.bold}>{kind === "Transfer" ? "From" : "Wallet"}</Text>
      <WalletPick value={wallet} set={W} />
      {kind === "Transfer" && (
        <>
          <Text style={s.bold}>To</Text>
          <WalletPick value={to} set={T} />
          <Field
            label="Fee from source wallet"
            placeholder="0.00 if the transfer is free"
            icon={Coins}
            numeric
            value={fee}
            set={F}
          />
        </>
      )}
      {stepped && error}
      {stepped && (
        <Button
          icon={ChevronRight}
          title="Continue"
          onPress={() =>
            run(() => {
              if (!wallet) throw Error("Choose a wallet.");
              if (kind === "Adjustment") money(amount, true);
              else positive(amount);
              if (kind === "Transfer") {
                if (!to || to === wallet)
                  throw Error("Choose a different destination wallet.");
                money(fee || "0");
              }
              setStep(1);
            })
          }
        />
      )}
        </>
      )}
      {(!stepped || step === 1) && (
        <>
          {stepped && (
            <Button
              light
              icon={ArrowLeft}
              title="Back to amount"
              onPress={() => setStep(0)}
            />
          )}
          {kind !== "Adjustment" && (
            <>
            <Text style={s.bold}>
              {kind === "Income" ? "Source" : "Category"}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7 }}>
              {(kind === "Income" ? sources : b.categories).map((x) => (
                <Pressable
                  key={x}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: category === x }}
                  onPress={() => C(x)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 7,
                    paddingHorizontal: 13,
                    paddingVertical: 11,
                    borderRadius: 14,
                    backgroundColor:
                      category === x ? colorForCategory(x) : categoryTint(x),
                  }}
                >
                  <View
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: 5,
                      backgroundColor:
                        category === x
                          ? x === "Other" || x === "Financial Charges"
                            ? colors.textPrimary
                            : "white"
                          : colorForCategory(x),
                    }}
                  />
                  <Text
                    style={{
                      color:
                        category === x
                          ? x === "Other" || x === "Financial Charges"
                            ? colors.textPrimary
                            : "white"
                          : purple,
                      fontWeight: "600",
                    }}
                  >
                    {x}
                  </Text>
                </Pressable>
              ))}
            </View>
            {kind === "Expense" && (
              <Field
                label="Subcategory (optional)"
                placeholder="e.g. Breakfast"
                icon={Tag}
                value={child}
                set={H}
              />
            )}
            </>
          )}
      <Field
        label="Note or merchant"
        placeholder="e.g. Breakfast at Auntie Abena"
        icon={StickyNote}
        value={note}
        set={N}
      />
      <DateField label="Date" value={date} set={D} maximum={iso()} />
      <Field
        label="Labels (comma separated)"
        placeholder="e.g. Work trip, family"
        icon={Tag}
        value={labels}
        set={L}
      />
      {error}
      <Button
        icon={Check}
        title={params.edit ? "Save changes" : "Save " + kind.toLowerCase()}
        onPress={() => run(submit)}
      />
        </>
      )}
      {params.edit && old && (
        <>
          <Button
            light
            icon={Copy}
            title="Duplicate as draft"
            onPress={() => go("Add", { copy: old.id })}
          />
          <Button
            light
            icon={Undo2}
            title={confirm ? "Confirm reversal" : "Reverse record"}
            onPress={() =>
              run(() => {
                if (!confirm) return R(true);
                save(post(b, { ...old, void: true }, true));
                finish();
              })
            }
          />
        </>
      )}
    </>
  );
}
function SwipeableWalletRow({
  w,
  onDelete,
  onOpen,
  onClose,
}: {
  w: WalletType;
  onDelete: (w: WalletType) => void;
  onOpen: (methods: SwipeableMethods) => void;
  onClose: (methods: SwipeableMethods) => void;
}) {
  const { b, show } = useBook();
  const swipeable = useRef<SwipeableMethods | null>(null);
  return (
    <Swipeable
      ref={swipeable}
      friction={1.5}
      rightThreshold={40}
      overshootRight={false}
      childrenContainerStyle={{ backgroundColor: colors.background }}
      onSwipeableOpen={() => {
        if (swipeable.current) onOpen(swipeable.current);
      }}
      onSwipeableClose={() => {
        if (swipeable.current) onClose(swipeable.current);
      }}
      renderRightActions={(_progress, _translation, methods) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={"Delete " + w.name}
          onPress={() => {
            methods.close();
            onDelete(w);
          }}
          style={({ pressed }) => ({
            width: 88,
            marginLeft: 8,
            borderRadius: 16,
            backgroundColor: colors.statusDanger,
            alignItems: "center",
            justifyContent: "center",
            gap: 3,
            opacity: pressed ? 0.75 : 1,
          })}
        >
          <Trash2 color="white" size={19} />
          <Text style={{ color: "white", fontWeight: "700", fontSize: 12 }}>
            Delete
          </Text>
        </Pressable>
      )}
    >
      <Row
        icon={walletIconMap[w.icon] || Wallet}
        tint={walletAccent(w)[0]}
        title={w.name}
        sub={w.archived ? "Archived" : w.date}
        right={show(balance(b, w))}
        onPress={() => go("WalletDetail", { id: w.id })}
        actions={[{ name: "delete", label: "Delete wallet" }]}
        onAction={(name) => name === "delete" && onDelete(w)}
      />
    </Swipeable>
  );
}
export function Wallets() {
  const { b, save, show } = useBook();
  const [pendingDelete, setPendingDelete] = useState<WalletType | null>(null);
  const openSwipeable = useRef<SwipeableMethods | null>(null);
  if (!b.wallets.length)
    return (
      <EmptyState
        icon={WalletCards}
        title="No wallets yet"
        description="Add a bank account, cash or mobile money wallet to start tracking your balances."
        actionLabel="New wallet"
        onAction={() => go("Wallet")}
      />
    );
  const linkedCount = pendingDelete
    ? b.records.filter(
        (e) => e.wallet === pendingDelete.id || e.to === pendingDelete.id,
      ).length
    : 0;
  const pendingBalance = pendingDelete ? balance(b, pendingDelete) : 0;
  function askDelete(w: WalletType) {
    openSwipeable.current?.close();
    openSwipeable.current = null;
    setPendingDelete(w);
  }
  function confirmDelete() {
    if (!pendingDelete) return;
    save(removeWallet(b, pendingDelete.id));
    setPendingDelete(null);
  }
  const message = pendingDelete
    ? [
        linkedCount
          ? "This also deletes " +
            linkedCount +
            " linked " +
            (linkedCount === 1 ? "record" : "records") +
            "."
          : "The wallet will be removed from your ledger.",
        pendingBalance
          ? "Its balance of " +
            show(pendingBalance) +
            " will be removed from your total."
          : "",
        "This cannot be undone.",
      ]
        .filter(Boolean)
        .join(" ")
    : "";
  return (
    <>
      <Button icon={Plus} title="New wallet" onPress={() => go("Wallet")} />
      {b.wallets.map((w) => (
        <SwipeableWalletRow
          key={w.id}
          w={w}
          onDelete={askDelete}
          onOpen={(methods) => {
            if (openSwipeable.current && openSwipeable.current !== methods)
              openSwipeable.current.close();
            openSwipeable.current = methods;
          }}
          onClose={(methods) => {
            if (openSwipeable.current === methods) openSwipeable.current = null;
          }}
        />
      ))}
      <ConfirmDialog
        visible={!!pendingDelete}
        title={"Delete " + (pendingDelete?.name ?? "wallet") + "?"}
        message={message}
        confirmLabel="Delete wallet"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  );
}
/** First-class wallet card: gradient, balance, this-month flow, quick-add. */
export function WalletCard({ w }: { w: WalletType }) {
  const { b, show } = useBook(),
    openAdd = useQuickAdd(),
    { start, end } = range("Month"),
    rows = b.records.filter(
      (e) =>
        !e.void &&
        e.date >= start &&
        e.date <= end &&
        (e.wallet === w.id || e.to === w.id),
    ),
    inAmt = rows.reduce(
      (n, e) => n + (e.kind === "Income" && e.wallet === w.id ? e.amount : 0),
      0,
    ),
    outAmt = rows.reduce((n, e) => {
      const v = effect(e, w.id);
      return n + (v < 0 ? -v : 0);
    }, 0);
  const Icon = walletIconMap[w.icon] || Wallet;
  return (
    <Pressable
      accessibilityLabel={w.name + " wallet"}
      onPress={() => go("WalletDetail", { id: w.id })}
      style={({ pressed }) => ({
        width: 274,
        marginRight: 12,
        opacity: pressed ? 0.88 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      <LinearGradient
        colors={walletAccent(w)}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: 24, padding: 18, height: 172, gap: 10 }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              flex: 1,
            }}
          >
            <View
              style={{
                backgroundColor: "#FFFFFF33",
                padding: 10,
                borderRadius: 14,
              }}
            >
              <Icon color="white" size={20} />
            </View>
            <View>
              <Text style={{ color: "white", fontWeight: "800", fontSize: 16 }}>
                {w.name}
              </Text>
              <Text style={{ color: "#FFFFFFCC", fontSize: 12 }}>
                {walletType(w)}
                {w.archived ? " · Archived" : ""}
              </Text>
            </View>
          </View>
          <Pressable
            accessibilityLabel={"Add record to " + w.name}
            hitSlop={10}
            onPress={() => openAdd({ wallet: w.id })}
            style={{
              backgroundColor: "white",
              borderRadius: 20,
              padding: 7,
            }}
          >
            <Text style={{ color: purple, fontWeight: "900", fontSize: 16 }}>
              +
            </Text>
          </Pressable>
        </View>
        {b.masked ? (
          <Text
            style={{ color: "white", fontWeight: "800", fontSize: 30 }}
          >
            {show(balance(b, w))}
          </Text>
        ) : (
          <AnimatedAmount
            value={balance(b, w)}
            style={{ color: "white", fontWeight: "800", fontSize: 30 }}
          />
        )}
        <View
          style={{
            marginTop: "auto",
            flexDirection: "row",
            gap: 16,
            borderTopWidth: 1,
            borderColor: "#FFFFFF33",
            paddingTop: 10,
          }}
        >
          <Text style={{ color: colors.brandAccent, fontSize: 13, fontWeight: "700" }}>
            ↓ {show(inAmt)} in
          </Text>
          <Text style={{ color: "white", fontSize: 13, fontWeight: "700" }}>
            ↑ {show(outAmt)} out
          </Text>
        </View>
      </LinearGradient>
    </Pressable>
  );
}
function BalanceSparkline({ w }: { w: WalletType }) {
  const { b } = useBook();
  const days = Array.from({ length: 14 }, (_, i) => shift(iso(), i - 13));
  const values = days.map((d) => balance(b, w, d));
  const min = Math.min(...values),
    max = Math.max(...values),
    span = Math.max(max - min, 1);
  return (
    <View style={s.card}>
      <Text style={s.sub}>Balance · last 14 days</Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-end",
          justifyContent: "space-between",
          height: 44,
          gap: 4,
        }}
      >
        {values.map((v, i) => (
          <View
            key={i}
            style={{
              flex: 1,
              height: 6 + ((v - min) / span) * 36,
              borderRadius: 4,
              backgroundColor: i === values.length - 1 ? purple : pale,
            }}
          />
        ))}
      </View>
    </View>
  );
}
/** Wallet is the parent screen: balance, scoped actions, sparkline, statement. */
export function WalletDetail() {
  const { b, show } = useBook(),
    p = useLocalSearchParams<{ id: string }>(),
    w = b.wallets.find((x) => x.id === p.id),
    openAdd = useQuickAdd();
  if (!w)
    return (
      <EmptyState
        icon={WalletCards}
        title="Wallet not found"
        description="This wallet may have been removed, or the link is out of date."
        actionLabel="View wallets"
        actionIcon={ChevronRight}
        onAction={() => go("Wallets")}
      />
    );
  const { start, end } = range("Month");
  const rows = b.records.filter(
    (e) => !e.void && (e.wallet === w.id || e.to === w.id),
  );
  const month = rows.filter((e) => e.date >= start && e.date <= end);
  const income = month.reduce(
    (n, e) => n + (e.kind === "Income" && e.wallet === w.id ? e.amount : 0),
    0,
  );
  const out = month.reduce((n, e) => {
    const v = effect(e, w.id);
    return n + (v < 0 ? -v : 0);
  }, 0);
  const Icon = walletIconMap[w.icon] || Wallet;
  const actions = [
    { label: "Spend", kind: "Expense" },
    { label: "Add money", kind: "Income" },
    { label: "Transfer", kind: "Transfer" },
    { label: "Reconcile", kind: "Adjustment" },
  ];
  return (
    <>
      <LinearGradient
        colors={walletAccent(w)}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: 26, padding: 22, gap: 8 }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View
            style={{ backgroundColor: "#FFFFFF33", padding: 10, borderRadius: 14 }}
          >
            <Icon color="white" size={20} />
          </View>
          <Text style={{ color: "white", fontSize: 15, flex: 1 }}>
            {w.name}
            {w.archived ? " · Archived" : ""}
          </Text>
          <Pressable
            accessibilityLabel="Edit wallet"
            hitSlop={10}
            onPress={() => go("Wallet", { id: w.id })}
          >
            <Text style={{ color: "white", fontWeight: "700" }}>Edit</Text>
          </Pressable>
        </View>
        {b.masked ? (
          <Text style={{ color: "white", fontWeight: "800", fontSize: 36 }}>
            {show(balance(b, w))}
          </Text>
        ) : (
          <AnimatedAmount
            value={balance(b, w)}
            style={{ color: "white", fontWeight: "800", fontSize: 36 }}
          />
        )}
        <Text style={{ color: "#FFFFFFCC", fontSize: 13 }}>
          {show(income)} in · {show(out)} out this month
        </Text>
      </LinearGradient>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {actions.map((a) => (
          <Pressable
            key={a.kind}
            accessibilityRole="button"
            accessibilityLabel={a.label + " in " + w.name}
            disabled={w.archived}
            onPress={() =>
              openAdd({
                wallet: w.id,
                kind: a.kind,
                adjust: a.kind === "Adjustment",
              })
            }
            style={({ pressed }) => ({
              flex: 1,
              backgroundColor: "white",
              borderRadius: 18,
              paddingVertical: 14,
              alignItems: "center",
              opacity: w.archived ? 0.45 : pressed ? 0.7 : 1,
            })}
          >
            <Text style={{ color: purple, fontWeight: "800", fontSize: 20 }}>
              +
            </Text>
            <Text style={{ color: colors.textPrimary, fontWeight: "700", fontSize: 12 }}>
              {a.label}
            </Text>
          </Pressable>
        ))}
      </View>
      <BalanceSparkline w={w} />
      <Section title="Statement" />
      <List
        rows={rows}
        wallet={w.id}
        empty={
          <EmptyState
            icon={ReceiptText}
            title="No transactions yet"
            description={
              w.archived
                ? "This archived wallet has no recorded transactions."
                : "Add money, record a purchase or make a transfer to see it in this statement."
            }
            actionLabel={w.archived ? undefined : "Add record"}
            onAction={
              w.archived ? undefined : () => openAdd({ wallet: w.id })
            }
          />
        }
      />
    </>
  );
}
export function WalletForm() {
  const { b, save, show } = useBook(),
    p = useLocalSearchParams<{ id: string }>(),
    w = b.wallets.find((x) => x.id === p.id),
    { run, error } = useAction(),
    openAdd = useQuickAdd();
  const [icon, I] = useState<WalletIcon>(w?.icon ?? "wallet"),
    [color, U] = useState<WalletColor>(w?.color ?? "indigo"),
    [name, N] = useState(w?.name || ""),
    [opening, O] = useState(w ? String(w.opening / 100) : "0"),
    [actual, A] = useState("");
  function submit(archive = false) {
    const trimmed = name.trim();
    if (
      !trimmed ||
      trimmed === "All" ||
      b.wallets.some((x) => x.id !== w?.id && x.name === trimmed)
    )
      throw Error("Give this wallet a unique name.");
    const date = w?.date || iso();
    if (!valid(date) || date > iso()) throw Error("Check opening date.");
    if (
      archive &&
      w &&
      !w.archived &&
      (balance(b, w) || active(b).length === 1)
    )
      throw Error(
        "Keep one active wallet and clear the balance before archiving.",
      );
    const next = w
      ? {
          ...w,
          icon,
          color,
          name: trimmed,
          archived: archive ? !w.archived : w.archived,
        }
      : {
          id: id(),
          name: trimmed,
          date,
          opening: money(opening, true),
          icon,
          color,
        };
    save({
      ...b,
      wallets: w
        ? b.wallets.map((x) => (x === w ? next : x))
        : [...b.wallets, next],
    });
    router.back();
  }
  const diff =
    w &&
    actual &&
    /^-?\d+(\.\d{1,2})?$/.test(actual) &&
    Math.abs(+actual) <= 1e10
      ? money(actual, true) - balance(b, w)
      : null;
  return (
    <>
      <Field
        label="Wallet name"
        placeholder="e.g. Savings account"
        icon={Wallet}
        value={name}
        set={N}
      />
      {w ? (
        <Row title="Balance" right={show(balance(b, w))} />
      ) : (
        <Field
          label="Amount (GHS)"
          placeholder="0.00"
          icon={PiggyBank}
          numeric
          value={opening}
          set={O}
        />
      )}
      <IconPicker
        label="Icon"
        options={walletIconOptions}
        value={icon}
        set={I}
      />
      <ColorPicker
        label="Color"
        options={walletColorOptions}
        value={color}
        set={U}
      />
      {error}
      <Button
        icon={Check}
        title="Save wallet"
        onPress={() => run(() => submit())}
      />
      {w && (
        <>
          <Button
            light
            title={w.archived ? "Reopen" : "Archive"}
            onPress={() => run(() => submit(true))}
          />
          {!w.archived && (
            <>
              <Field
                label="Compare with actual balance"
                placeholder="GH₵ amount you can see right now"
                icon={Scale}
                numeric
                value={actual}
                set={A}
              />
              {diff !== null && (
                <Row
                  title="Difference"
                  right={show(diff)}
                  onPress={
                    diff
                      ? () =>
                          go("Add", {
                            wallet: w.id,
                            amount: String(diff / 100),
                            adjust: "1",
                          })
                      : undefined
                  }
                />
              )}
            </>
          )}
          <Section title="Statement" />
          <List
            rows={b.records.filter(
              (e) => !e.void && (e.wallet === w.id || e.to === w.id),
            )}
            wallet={w.id}
            empty={
              <EmptyState
                icon={ReceiptText}
                title="No transactions yet"
                description={
                  w.archived
                    ? "This archived wallet has no recorded transactions."
                    : "Add money, record a purchase or make a transfer to see it in this statement."
                }
                actionLabel={w.archived ? undefined : "Add record"}
                onAction={
                  w.archived ? undefined : () => openAdd({ wallet: w.id })
                }
              />
            }
          />
        </>
      )}
    </>
  );
}
