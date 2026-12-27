import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  AppState,
  Platform,
  Text,
  View,
  ActivityIndicator,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import * as Auth from "expo-local-authentication";
import * as Capture from "expo-screen-capture";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { Context } from "../context";
import { Book, format, initial, upgradeBook } from "../ledger";
import { lockSetting, read, setLock, write } from "../store";
import { Fingerprint } from "lucide-react-native";
import { Brand, Button, Fade, mint, purple } from "../ui";
export default function Layout() {
  const [b, set] = useState<Book | null>(null),
    [loading, load] = useState(true),
    [lock, L] = useState(false),
    [closed, C] = useState(false),
    [error, E] = useState("");
  // Keep every screen — including Home cards — on the current wallet shape,
  // even when a hot reload preserves an older in-memory book.
  const book = b ? upgradeBook(b) : null;
  function save(next: Book) {
    write(next);
    set(next);
  }
  useEffect(() => {
    const init = setTimeout(() => {
      try {
        L(lockSetting());
        C(lockSetting());
        set(upgradeBook(read() ?? initial(true)));
      } catch (e) {
        E((e as Error).message);
      }
    }, 0);
    const t = setTimeout(() => load(false), 1050);
    return () => {
      clearTimeout(t);
      clearTimeout(init);
    };
  }, []);
  useEffect(() => {
    if (Platform.OS === "android") {
      if (lock) Capture.preventScreenCaptureAsync().catch(() => {});
      else Capture.allowScreenCaptureAsync().catch(() => {});
    }
    const sub = AppState.addEventListener("change", (state) => {
      if (lock && state === "background") C(true);
    });
    return () => sub.remove();
  }, [lock]);
  async function authenticate() {
    try {
      const r = await Auth.authenticateAsync({
        promptMessage: "Unlock PocketLedger",
      });
      if (!r.success)
        throw Error("Unlock failed. Check device security and retry.");
      if (closed) C(false);
      else {
        setLock(!lock);
        L(!lock);
      }
      E("");
    } catch (e) {
      if (!closed) Alert.alert("Device lock", (e as Error).message);
      else E((e as Error).message);
    }
  }
  if (loading || !book || closed)
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: purple,
          justifyContent: "center",
          padding: 32,
        }}
      >
        <StatusBar style="light" />
        <Fade duration={750}>
          <Brand />
          {loading ? (
            <ActivityIndicator color={mint} />
          ) : closed ? (
            <Button light icon={Fingerprint} title="Unlock" onPress={authenticate} />
          ) : null}
          <Text style={{ color: "white" }}>{error}</Text>
        </Fade>
      </View>
    );
  return (
    <Context.Provider
      value={{
        b: book,
        save,
        show: book.masked ? () => "••••••" : format,
        lock,
        toggle: authenticate,
      }}
    >
      <StatusBar style="dark" />
      <GestureHandlerRootView style={{ flex: 1 }}>
        <BottomSheetModalProvider>
          <Stack
            screenOptions={{ headerShown: false, animation: "fade_from_bottom" }}
          />
        </BottomSheetModalProvider>
      </GestureHandlerRootView>
    </Context.Provider>
  );
}
