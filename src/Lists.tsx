import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  Banknote,
  ChevronRight,
  Circle,
  CircleCheck,
  ClipboardList,
  Hash,
  ListPlus,
  Package,
  Plus,
  StickyNote,
  Trash2,
} from "lucide-react-native";
import { useBook } from "./context";
import { id, type List, type ListItem, positive } from "./ledger";
import {
  Button,
  colors,
  EmptyState,
  Field,
  go,
  muted,
  Row,
  s,
  Section,
  useAction,
} from "./ui";

function listSummary(list: List) {
  const open = list.items.filter((item) => !item.done).length;
  if (!list.items.length) return "No items yet";
  return (
    open +
    " open · " +
    list.items.length +
    (list.items.length === 1 ? " item" : " items")
  );
}
function listTotal(list: List) {
  return list.items.reduce((sum, item) => sum + item.amount, 0);
}

export function Lists() {
  const { b, show } = useBook();
  return (
    <>
      <Section
        title="Your lists"
        action="Add list"
        onPress={() => go("ListForm")}
      />
      {b.lists.length ? (
        <View style={s.card}>
          {b.lists.map((list) => {
            const total = listTotal(list);
            return (
              <Row
                key={list.id}
                icon={ClipboardList}
                title={list.name}
                sub={listSummary(list)}
                right={total ? show(total) : undefined}
                onPress={() => go("ListDetail", { id: list.id })}
              />
            );
          })}
        </View>
      ) : (
        <EmptyState
          icon={ClipboardList}
          title="No lists yet"
          description="Create a list for anything — shopping, subscriptions, recreation or your own idea."
          actionLabel="Add list"
          onAction={() => go("ListForm")}
        />
      )}
    </>
  );
}

export function ListForm() {
  const { b, save } = useBook();
  const { run, error } = useAction();
  const [name, setName] = useState("");
  return (
    <>
      <Field
        label="List name"
        placeholder="e.g. Shopping List, Subscription List, Recreational List"
        icon={ListPlus}
        value={name}
        set={setName}
      />
      {error}
      <Button
        icon={Plus}
        title="Save list"
        onPress={() =>
          run(() => {
            const trimmed = name.trim();
            if (!trimmed) throw Error("Enter a name for the list.");
            if (trimmed.length > 60) throw Error("Use a shorter list name.");
            if (
              b.lists.some(
                (list) => list.name.toLowerCase() === trimmed.toLowerCase(),
              )
            )
              throw Error("A list with this name already exists.");
            save({
              ...b,
              lists: [
                ...b.lists,
                { id: id(), name: trimmed, created: Date.now(), items: [] },
              ],
            });
            if (router.canGoBack()) router.back();
            else router.replace("/Lists" as never);
          })
        }
      />
    </>
  );
}

export function ListDetail() {
  const params = useLocalSearchParams<{ id: string }>();
  const { b, save, show } = useBook();
  const [confirm, setConfirm] = useState(false);
  const found = b.lists.find((item) => item.id === params.id);
  if (!found)
    return (
      <EmptyState
        icon={ClipboardList}
        title="List not found"
        description="This list may have been deleted, or the link is out of date."
        actionLabel="View lists"
        actionIcon={ChevronRight}
        onAction={() => go("Lists")}
      />
    );
  const list: List = found;

  const update = (next: List) =>
    save({ ...b, lists: b.lists.map((x) => (x.id === next.id ? next : x)) });

  function toggle(target: ListItem) {
    update({
      ...list,
      items: list.items.map((item) =>
        item.id === target.id ? { ...item, done: !item.done } : item,
      ),
    });
  }

  function remove(target: ListItem) {
    update({
      ...list,
      items: list.items.filter((item) => item.id !== target.id),
    });
  }

  function removeList() {
    save({ ...b, lists: b.lists.filter((item) => item.id !== list.id) });
    if (router.canGoBack()) router.back();
    else router.replace("/Lists" as never);
  }

  const total = listTotal(list);
  return (
    <>
      <View style={s.card}>
        <Row
          icon={ClipboardList}
          title={list.name}
          sub={listSummary(list)}
          right={total ? show(total) : undefined}
        />
      </View>
      <Section
        title="Items"
        action="Add item"
        onPress={() => go("ListItemForm", { id: list.id })}
      />
      {list.items.length ? (
        list.items.map((item) => (
          <View key={item.id} style={s.card}>
            <View style={s.row}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: item.done }}
                accessibilityLabel={
                  item.done
                    ? "Mark " + item.name + " as not done"
                    : "Mark " + item.name + " as done"
                }
                hitSlop={8}
                onPress={() => toggle(item)}
              >
                {item.done ? (
                  <CircleCheck color={colors.statusSuccess} size={24} />
                ) : (
                  <Circle color={muted} size={24} />
                )}
              </Pressable>
              <View style={{ flex: 1, gap: 3 }}>
                <Text
                  style={[
                    s.bold,
                    item.done && {
                      color: muted,
                      textDecorationLine: "line-through",
                    },
                  ]}
                >
                  {item.name}
                </Text>
                {(item.quantity > 1 || !!item.note) && (
                  <Text style={s.sub}>
                    {[
                      item.quantity > 1 ? "Qty " + item.quantity : "",
                      item.note,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                )}
              </View>
              {item.amount > 0 && (
                <Text style={[s.bold, item.done && { color: muted }]}>
                  {show(item.amount)}
                </Text>
              )}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={"Remove " + item.name}
                hitSlop={8}
                onPress={() => remove(item)}
              >
                <Trash2 color={muted} size={19} />
              </Pressable>
            </View>
          </View>
        ))
      ) : (
        <EmptyState
          icon={ClipboardList}
          title="No items yet"
          description="Add an item to start filling this list."
          actionLabel="Add your first item"
          onAction={() => go("ListItemForm", { id: list.id })}
        />
      )}
      <Section title="Manage list" />
      {!confirm ? (
        <Button
          light
          icon={Trash2}
          title="Delete list"
          onPress={() => setConfirm(true)}
        />
      ) : (
        <>
          <Button
            icon={Trash2}
            title="Confirm delete list"
            onPress={removeList}
          />
          <Button light title="Keep list" onPress={() => setConfirm(false)} />
        </>
      )}
    </>
  );
}

export function ListItemForm() {
  const params = useLocalSearchParams<{ id: string }>();
  const { b, save } = useBook();
  const { run, error } = useAction();
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [qty, setQty] = useState("1");
  const [amount, setAmount] = useState("");
  const found = b.lists.find((item) => item.id === params.id);
  if (!found)
    return (
      <EmptyState
        icon={ClipboardList}
        title="List not found"
        description="This list may have been deleted, or the link is out of date."
        actionLabel="View lists"
        actionIcon={ChevronRight}
        onAction={() => go("Lists")}
      />
    );
  const list: List = found;

  function addItem() {
    const trimmed = name.trim();
    if (!trimmed) throw Error("Enter an item name.");
    if (trimmed.length > 80) throw Error("Use a shorter item name.");
    if (!Number.isInteger(+qty) || +qty < 1 || +qty > 1000)
      throw Error("Enter a quantity from 1 to 1,000.");
    const value = amount.trim() ? positive(amount) : 0;
    const item: ListItem = {
      id: id(),
      name: trimmed,
      note: note.trim(),
      quantity: +qty,
      amount: value,
      done: false,
    };
    save({
      ...b,
      lists: b.lists.map((x) =>
        x.id === list.id ? { ...list, items: [...list.items, item] } : x,
      ),
    });
    if (router.canGoBack()) router.back();
    else go("ListDetail", { id: list.id });
  }

  return (
    <>
      <Section title={"Add to " + list.name} />
      <Field
        label="Item"
        placeholder="e.g. Bag of rice"
        icon={Package}
        value={name}
        set={setName}
      />
      <Field
        label="Details (optional)"
        placeholder="e.g. 2 kg, renews monthly"
        icon={StickyNote}
        value={note}
        set={setNote}
      />
      <Field
        label="Quantity"
        placeholder="1"
        icon={Hash}
        numeric
        value={qty}
        set={setQty}
      />
      <Field
        label="Amount (optional, GHS)"
        placeholder="e.g. 45.00"
        icon={Banknote}
        numeric
        value={amount}
        set={setAmount}
      />
      {error}
      <Button icon={Plus} title="Add item" onPress={() => run(addItem)} />
    </>
  );
}
