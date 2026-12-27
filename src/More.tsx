import { useState } from "react";
import { Platform, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  Check,
  Copy,
  ChartColumn,
  ShoppingBasket,
  CalendarDays,
  Wallet,
  Settings2,
  ShieldCheck,
  Info,
  Package,
  ScrollText,
  History,
  FolderPlus,
  KeyRound,
} from "lucide-react-native";
import { getRandomBytes } from "expo-crypto";
import { setStringAsync } from "expo-clipboard";
import { useBook } from "./context";
import { Book, initial, total } from "./ledger";
import { Brand, Button, Field, go, Row, s, Section, useAction } from "./ui";
import { hex, open, seal } from "./vault";
import { List } from "./Records";
const links = {
  Wallets: Wallet,
  Reports: ChartColumn,
  Shopping: ShoppingBasket,
  Subscriptions: CalendarDays,
  History,
  Products: Package,
  About: Info,
  "Terms of Service": ScrollText,
};
export function More() {
  const { b, lock } = useBook();
  return (
    <>
      <Section title="Settings" />
      <View style={s.card}>
        <Row
          icon={Settings2}
          title="Settings"
          sub={
            (lock ? "Device lock on" : "Device lock off") +
            " · " +
            (b.masked ? "Balances hidden" : "Balances shown")
          }
          onPress={() => go("Settings")}
        />
        <Row
          icon={ShieldCheck}
          title="Backup"
          sub="Encrypted backup and recovery"
          onPress={() => go("Backup")}
        />
      </View>
      <View style={s.card}>
        {Object.entries(links).map(([title, icon]) => (
          <Row
            key={title}
            title={title}
            icon={icon}
            onPress={() => go(title)}
          />
        ))}
      </View>
      <Text style={s.sub}>Developed by EnochMK</Text>
    </>
  );
}
export function Information() {
  const { page } = useLocalSearchParams(),
    { b } = useBook();
  if (page === "History")
    return (
      <>
        <Section title="Previous versions and reversals" />
        <List
          history
          rows={[...b.history, ...b.records.filter((e) => e.void)]}
        />
      </>
    );
  return (
    <>
      <View style={s.hero}>
        <Brand />
      </View>
      {page === "Products" ? (
        <>
          <Row
            title="Wallet tracker"
            sub="Compare cash, bank and mobile money balances."
            onPress={() => go("Wallets")}
          />
          <Row
            title="Spending reports"
            sub="See where your cedis went."
            onPress={() => go("Reports")}
          />
          <Row
            title="Budget planner"
            sub="Set limits by category."
            onPress={() => go("Budget")}
          />
          <Row
            title="Shopping lists"
            sub="Compare estimates with your receipts."
            onPress={() => go("Shopping")}
          />
          <Row
            title="Subscriptions"
            sub="Keep track of renewals."
            onPress={() => go("Subscriptions")}
          />
        </>
      ) : page === "About" ? (
        <>
          <Section title="PocketLedger · Personal beta" />
          <Text style={s.sub}>
            A private spending notebook built for daily life in Ghana. Record a
            trotro fare, a MoMo transfer or a grocery trip and review your week
            in cedis.
          </Text>
          <Text style={s.sub}>
            Your first ledger contains fictional examples. Start fresh in
            Settings when you want an empty ledger.
          </Text>
          <Button icon={Package} title="Explore products" onPress={() => go("Products")} />
        </>
      ) : (
        <>
          <Section title="Personal testing" />
          <Text style={s.sub}>
            Use this beta with fictional data. By using PocketLedger you agree
            to record only data you have permission to use. Never enter account
            passwords or mobile money PINs.
          </Text>
          <Section title="Your records" />
          <Text style={s.sub}>
            You control your entries. PocketLedger calculates totals from what
            you enter. It cannot verify balances, initiate payments or cancel a
            provider’s subscription. Check your statements before making
            decisions.
          </Text>
          <Section title="Storage and recovery" />
          <Text style={s.sub}>
            Records stay on this device. Browser preview uses unencrypted local
            storage. Deleting app data, resetting your ledger or losing your
            device can erase records. Store a backup and its recovery key
            separately. EnochMK cannot recover a lost key.
          </Text>
          <Section title="Beta limitations" />
          <Text style={s.sub}>
            Features may change and errors may occur. Stop using the app and
            clear your local data if you no longer agree to these testing terms.
          </Text>
        </>
      )}
    </>
  );
}
export function Settings() {
  const { b, save, lock, toggle } = useBook(),
    [name, N] = useState(""),
    [confirm, C] = useState(false),
    { run, error } = useAction();
  return (
    <>
      <Section title="Privacy" />
      <Button
        light
        title={b.masked ? "Show balances" : "Hide balances"}
        onPress={() => save({ ...b, masked: !b.masked })}
      />
      {Platform.OS === "android" && (
        <Button
          light
          title={lock ? "Disable device lock" : "Enable device lock"}
          onPress={toggle}
        />
      )}
      <Section title="Expense categories" />
      <Text style={s.sub}>{b.categories.join(" · ")}</Text>
      <Field
        label="New category"
        placeholder="e.g. Pets"
        icon={FolderPlus}
        value={name}
        set={N}
      />
      {error}
      <Button
        title="Add category"
        onPress={() =>
          run(() => {
            const n = name.trim();
            if (!n || ["All", ...b.categories].includes(n) || n.includes(" / "))
              throw Error("Use a unique category name.");
            save({ ...b, categories: [...b.categories, n] });
            N("");
          })
        }
      />
      <Section title="Reset ledger" />
      <Text style={s.sub}>
        This replaces all current data. Back up your records first.
      </Text>
      {!confirm ? (
        <Button light title="Reset options" onPress={() => C(true)} />
      ) : (
        <>
          {[false, true].map((x) => (
            <Button
              key={String(x)}
              title={
                x ? "Replace with demo data" : "Delete data and start empty"
              }
              onPress={() => {
                save(initial(x));
                router.dismissAll();
                router.replace("/");
              }}
            />
          ))}
        </>
      )}
    </>
  );
}
export function Backup() {
  const { b, save, show } = useBook(),
    [text, T] = useState(""),
    [key, K] = useState(""),
    [preview, P] = useState<Book | null>(null),
    { run, error } = useAction(),
    [message, M] = useState("");
  async function copy(v: string) {
    try {
      await setStringAsync(v);
      M("Copied. Save it outside the app.");
    } catch {
      M("Select the text and copy it manually.");
    }
  }
  return (
    <>
      <Text style={s.sub}>
        Save both parts separately before leaving. Anyone with both can read
        your ledger. Paste both below to check a backup before restoring.
      </Text>
      <Button
        icon={ShieldCheck}
        title="Create encrypted backup"
        onPress={() =>
          run(() => {
            const k = hex(getRandomBytes(32));
            T(seal(b, k, getRandomBytes(24)));
            K(k);
            P(null);
            M("");
          })
        }
      />
      <Field
        multi
        icon={ShieldCheck}
        placeholder="Paste the encrypted backup you created"
        label="Encrypted backup"
        value={text}
        set={(v) => {
          T(v);
          P(null);
        }}
      />
      <Button light icon={Copy} title="Copy backup" onPress={() => copy(text)} />
      <Field
        multi
        icon={KeyRound}
        placeholder="Paste the recovery key saved with the backup"
        label="Recovery key"
        value={key}
        set={(v) => {
          K(v);
          P(null);
        }}
      />
      <Button light icon={Copy} title="Copy key" onPress={() => copy(key)} />
      <Text>{message}</Text>
      {error}
      <Button
        icon={Check}
        title="Check backup"
        onPress={() => run(() => P(open(text.trim(), key.trim())))}
      />
      {preview && (
        <>
          <Text style={s.bold}>
            {preview.wallets.length} wallets · {preview.records.length} entries
            · {show(total(preview))}
          </Text>
          <Button
            title="Replace current ledger with backup"
            onPress={() => {
              save(preview);
              router.dismissAll();
              router.replace("/");
            }}
          />
        </>
      )}
    </>
  );
}
