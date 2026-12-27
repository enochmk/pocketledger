import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  View,
  Text,
  Pressable,
  ScrollView,
  Image,
} from "react-native";
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
} from "@gorhom/bottom-sheet";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowLeft,
  House,
  History,
  Plus,
  ChartPie,
  Menu,
} from "lucide-react-native";
import { Fade, logo, mint, muted, paper, purple, s } from "./ui";
import {
  registerQuickAdd,
  useBook,
  type QuickAddRequest,
} from "./context";
import { Home, Reports } from "./Home";
import {
  Records,
  Add,
  Wallets,
  WalletDetail,
  WalletForm,
} from "./Records";
import { Budget } from "./Plans";
import { Lists, ListForm, ListDetail, ListItemForm } from "./Lists";
import { More, Information, Backup, Settings } from "./More";
const tabs = ["Home", "Records", "Add", "Budget", "More"];
const icons = [House, History, Plus, ChartPie, Menu];
const pages: Record<string, React.ComponentType> = {
  Home,
  Records,
  Add,
  Budget,
  More,
  Wallets,
  WalletDetail,
  Wallet: WalletForm,
  Reports,
  Lists,
  ListForm,
  ListDetail,
  ListItemForm,
  Backup,
  Settings,
};
export default function Shell() {
  const { page = "Home", id } = useLocalSearchParams<{
    page: string;
    id?: string;
  }>();
  const Screen = pages[page] ?? Information;
  const { b } = useBook();
  const sheetRef = useRef<BottomSheetModal>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [req, setReq] = useState<(QuickAddRequest & { nonce: number }) | null>(null);
  const [plus] = useState(() => new Animated.Value(0));
  const snapPoints = useMemo(() => ["42%", "92%"], []);
  const openAdd = useCallback((r: QuickAddRequest = {}) => {
    setReq({ ...r, nonce: Date.now() });
    setTimeout(() => sheetRef.current?.present(), 60);
  }, []);
  useEffect(() => {
    registerQuickAdd(openAdd);
    return () => registerQuickAdd(null);
  }, [openAdd]);
  useEffect(() => {
    Animated.spring(plus, {
      toValue: sheetOpen ? 1 : 0,
      friction: 6,
      tension: 90,
      useNativeDriver: true,
    }).start();
  }, [sheetOpen, plus]);
  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        pressBehavior="close"
      />
    ),
    [],
  );
  const title =
    page === "WalletDetail"
      ? b.wallets.find((x) => x.id === id)?.name || "Wallet"
      : page === "Wallet"
        ? b.wallets.some((x) => x.id === id)
          ? "Edit wallet"
          : "New wallet"
        : page === "ListDetail"
          ? b.lists.find((x) => x.id === id)?.name || "List"
          : page === "ListForm"
            ? "New list"
            : page === "ListItemForm"
              ? "Add item"
              : page;
  const presetWallet = req?.wallet
    ? b.wallets.find((x) => x.id === req.wallet)
    : undefined;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1, width: "100%", maxWidth: 620, alignSelf: "center" }}
      >
        <View style={[s.row, { paddingHorizontal: 20, paddingVertical: 14 }]}>
          {page === "Home" ? (
            <Image
              source={logo}
              style={{ width: 39, height: 39, borderRadius: 13 }}
            />
          ) : (
            <Pressable
              hitSlop={12}
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace("/")
              }
            >
              <ArrowLeft color={purple} />
            </Pressable>
          )}
          <Text style={[s.title, { flex: 1, fontSize: 22 }]}>
            {page === "Home" ? "PocketLedger" : title}
          </Text>
        </View>
        <ScrollView
          key={page}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: 18,
            paddingTop: 6,
            paddingBottom: 48,
          }}
        >
          <Fade>
            <Screen />
          </Fade>
        </ScrollView>
        <View
          style={{
            flexDirection: "row",
            backgroundColor: "white",
            paddingVertical: 10,
          }}
        >
          {tabs.map((x, i) => {
            const Icon = icons[i],
              color = x === page ? purple : muted;
            return (
              <Pressable
                key={x}
                accessibilityLabel={x}
                testID={i === 2 ? "quick-add" : undefined}
                style={{
                  flex: 1,
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                }}
                onPress={() => {
                  if (x === "Add") {
                    if (sheetOpen) sheetRef.current?.dismiss();
                    else openAdd();
                  } else if (x !== page)
                    router.navigate(x === "Home" ? "/" : (("/" + x) as any));
                }}
              >
                {i === 2 ? (
                  <Animated.View
                    style={{
                      backgroundColor: purple,
                      borderRadius: 26,
                      padding: 15,
                      marginTop: -24,
                      borderWidth: 4,
                      borderColor: "white",
                      shadowColor: purple,
                      shadowOpacity: 0.35,
                      shadowRadius: 10,
                      shadowOffset: { width: 0, height: 6 },
                      elevation: 8,
                      transform: [
                        {
                          rotate: plus.interpolate({
                            inputRange: [0, 1],
                            outputRange: ["0deg", "45deg"],
                          }),
                        },
                      ],
                    }}
                  >
                    <Plus color={mint} size={26} />
                  </Animated.View>
                ) : (
                  <>
                    <Icon color={color} size={22} />
                    <Text style={{ fontSize: 12, fontWeight: "600", color }}>
                      {x}
                    </Text>
                  </>
                )}
              </Pressable>
            );
          })}
        </View>
      </KeyboardAvoidingView>
      <BottomSheetModal
        ref={sheetRef}
        snapPoints={snapPoints}
        enableDynamicSizing={false}
        index={0}
        backdropComponent={renderBackdrop}
        onDismiss={() => setSheetOpen(false)}
        onChange={() => setSheetOpen(true)}
        keyboardBehavior="extend"
        keyboardBlurBehavior="restore"
        android_keyboardInputMode="adjustResize"
      >
        <BottomSheetScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 4,
            paddingBottom: 48,
            gap: 16,
          }}
        >
          <View style={{ gap: 2 }}>
            <Text style={[s.title, { fontSize: 20 }]}>New record</Text>
            <Text style={s.sub}>
              {presetWallet
                ? "Saving to " + presetWallet.name + " · drag up for all fields"
                : "Drag up for all fields, down to dismiss"}
            </Text>
          </View>
          {req && (
            <Add
              key={req.nonce}
              preset={req}
              stepped
              onSaved={() => sheetRef.current?.dismiss()}
            />
          )}
        </BottomSheetScrollView>
      </BottomSheetModal>
    </SafeAreaView>
  );
}
