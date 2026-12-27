import { createContext, useContext } from "react";
import { router } from "expo-router";
import { Book, format } from "./ledger";
export const Context = createContext<{
  b: Book;
  save: (b: Book) => void;
  show: typeof format;
  lock: boolean;
  toggle: () => void;
}>(null!);
export const useBook = () => useContext(Context);

export type QuickAddRequest = {
  wallet?: string;
  kind?: string;
  amount?: string;
  adjust?: boolean;
};
let quickHandler: ((r: QuickAddRequest) => void) | null = null;
/** Shell registers the bottom-sheet opener here; pages just call useQuickAdd. */
export function registerQuickAdd(
  handler: ((r: QuickAddRequest) => void) | null,
) {
  quickHandler = handler;
}
export function useQuickAdd() {
  return (r: QuickAddRequest = {}) => {
    if (quickHandler) {
      quickHandler(r);
      return;
    }
    router.push({
      pathname: "/Add" as never,
      params: {
        ...(r.wallet ? { wallet: r.wallet } : {}),
        ...(r.kind ? { kind: r.kind } : {}),
        ...(r.amount ? { amount: r.amount } : {}),
        ...(r.adjust ? { adjust: "1" } : {}),
      } as never,
    });
  };
}
