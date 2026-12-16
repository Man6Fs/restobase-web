"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type {
  CartBranchRef,
  CartLineItem,
  CartModifierSelection,
  CartSnapshot,
} from "../types";

const STORAGE_KEY = "restobase_public_cart_v1";

const EMPTY_CART: CartSnapshot = {
  branch: null,
  currencySymbol: "S/",
  items: [],
};

let cachedRawStorage: string | null | undefined = undefined;
let cachedSnapshot: CartSnapshot = EMPTY_CART;
const listeners = new Set<() => void>();

function emitCartChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

function readCartSnapshot(): CartSnapshot {
  if (typeof window === "undefined") {
    return EMPTY_CART;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRawStorage) {
      return cachedSnapshot;
    }

    cachedRawStorage = raw;
    if (!raw) {
      cachedSnapshot = EMPTY_CART;

      return cachedSnapshot;
    }

    const parsed = JSON.parse(raw) as Partial<CartSnapshot>;
    cachedSnapshot = {
      branch: parsed.branch ?? null,
      currencySymbol: parsed.currencySymbol ?? "S/",
      items: Array.isArray(parsed.items) ? parsed.items : [],
    };

    return cachedSnapshot;
  } catch {
    cachedRawStorage = null;
    cachedSnapshot = EMPTY_CART;

    return cachedSnapshot;
  }
}

function writeCartSnapshot(next: CartSnapshot): void {
  cachedSnapshot = next;
  if (typeof window !== "undefined") {
    try {
      const serialized = JSON.stringify(next);
      cachedRawStorage = serialized;
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      // Mantiene el carrito en memoria si storage está restringido.
    }
  }
  emitCartChange();
}

function subscribeCart(listener: () => void): () => void {
  listeners.add(listener);

  const handleStorageEvent = (event: StorageEvent): void => {
    if (event.key === STORAGE_KEY) {
      cachedRawStorage = undefined;
      listener();
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorageEvent);
  }

  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorageEvent);
    }
  };
}

function getServerCartSnapshot(): CartSnapshot {
  return EMPTY_CART;
}

export function buildCartLineKey(
  menuItemId: number,
  modifiers: CartModifierSelection[],
  notes: string,
): string {
  const sortedOptionIds = [...modifiers]
    .map((m) => m.option_id)
    .sort((a, b) => a - b)
    .join(",");

  return `${menuItemId}|${sortedOptionIds}|${notes.trim().toLowerCase()}`;
}

export function calculateCartLineTotal(line: CartLineItem): number {
  const modifiersSum = line.modifiers.reduce(
    (sum, mod) => sum + mod.price_adjustment,
    0,
  );

  return Math.round((line.unitPrice + modifiersSum) * line.quantity * 100) / 100;
}

export interface AddToCartInput {
  branch: CartBranchRef;
  currencySymbol: string;
  menuItemId: number;
  sku: string;
  name: string;
  unitPrice: number;
  quantity: number;
  modifiers: CartModifierSelection[];
  notes: string;
  replaceBranchIfDifferent?: boolean;
}

export interface AddToCartResult {
  added: boolean;
  replacedBranch: boolean;
  requiresBranchConfirmation: boolean;
  currentBranchName: string | null;
}

interface CartContextValue {
  cart: CartSnapshot;
  totalItems: number;
  totalAmount: number;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  hasDifferentBranch: (branchId: number) => boolean;
  addItem: (input: AddToCartInput) => AddToCartResult;
  updateQuantity: (lineKey: string, quantity: number) => void;
  removeItem: (lineKey: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const cart = useSyncExternalStore(
    subscribeCart,
    readCartSnapshot,
    getServerCartSnapshot,
  );
  const [drawerOpen, setDrawerOpen] = useState(false);

  const hasDifferentBranch = useCallback((branchId: number): boolean => {
    const current = readCartSnapshot();

    return (
      current.branch !== null &&
      current.branch.id !== branchId &&
      current.items.length > 0
    );
  }, []);

  const addItem = useCallback((input: AddToCartInput): AddToCartResult => {
    const current = readCartSnapshot();
    const isDifferentBranch =
      current.branch !== null &&
      current.branch.id !== input.branch.id &&
      current.items.length > 0;

    if (isDifferentBranch && input.replaceBranchIfDifferent === false) {
      return {
        added: false,
        replacedBranch: false,
        requiresBranchConfirmation: true,
        currentBranchName: current.branch?.name ?? null,
      };
    }

    const baseItems = isDifferentBranch ? [] : current.items;
    const lineKey = buildCartLineKey(
      input.menuItemId,
      input.modifiers,
      input.notes,
    );

    const existing = baseItems.find((item) => item.lineKey === lineKey);
    const nextItems = existing
      ? baseItems.map((item) =>
          item.lineKey === lineKey
            ? { ...item, quantity: Math.min(50, item.quantity + input.quantity) }
            : item,
        )
      : [
          ...baseItems,
          {
            lineKey,
            menuItemId: input.menuItemId,
            sku: input.sku,
            name: input.name,
            unitPrice: input.unitPrice,
            quantity: input.quantity,
            modifiers: input.modifiers,
            notes: input.notes.trim(),
          },
        ];

    writeCartSnapshot({
      branch: input.branch,
      currencySymbol: input.currencySymbol,
      items: nextItems,
    });

    return {
      added: true,
      replacedBranch: isDifferentBranch,
      requiresBranchConfirmation: false,
      currentBranchName: current.branch?.name ?? null,
    };
  }, []);

  const updateQuantity = useCallback((lineKey: string, quantity: number) => {
    const current = readCartSnapshot();
    const nextItems =
      quantity <= 0
        ? current.items.filter((item) => item.lineKey !== lineKey)
        : current.items.map((item) =>
            item.lineKey === lineKey
              ? { ...item, quantity: Math.min(50, quantity) }
              : item,
          );

    writeCartSnapshot({
      ...current,
      branch: nextItems.length === 0 ? null : current.branch,
      items: nextItems,
    });
  }, []);

  const removeItem = useCallback((lineKey: string) => {
    const current = readCartSnapshot();
    const nextItems = current.items.filter((item) => item.lineKey !== lineKey);

    writeCartSnapshot({
      ...current,
      branch: nextItems.length === 0 ? null : current.branch,
      items: nextItems,
    });
  }, []);

  const clearCart = useCallback(() => {
    writeCartSnapshot(EMPTY_CART);
  }, []);

  const totalItems = useMemo(
    () => cart.items.reduce((acc, item) => acc + item.quantity, 0),
    [cart.items],
  );

  const totalAmount = useMemo(
    () =>
      Math.round(
        cart.items.reduce(
          (acc, item) => acc + calculateCartLineTotal(item),
          0,
        ) * 100,
      ) / 100,
    [cart.items],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      totalItems,
      totalAmount,
      drawerOpen,
      setDrawerOpen,
      hasDifferentBranch,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [
      cart,
      totalItems,
      totalAmount,
      drawerOpen,
      hasDifferentBranch,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart debe utilizarse dentro de CartProvider.");
  }

  return context;
}
