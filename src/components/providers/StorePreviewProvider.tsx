"use client";

import * as React from "react";
import type { ProductRecord } from "@/lib/catalog/types";

export interface PreviewCartItem {
  product: ProductRecord;
  quantity: number;
}

interface ToastMessage {
  id: number;
  text: string;
}

interface StorePreviewContextValue {
  cartItems: PreviewCartItem[];
  wishlistIds: string[];
  cartCount: number;
  wishlistCount: number;
  isCartOpen: boolean;
  isWishlistOpen: boolean;
  isSearchOpen: boolean;
  reduceMotion: boolean;
  setCartOpen: (open: boolean) => void;
  setWishlistOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  toggleReduceMotion: () => void;
  addToCartPreview: (product: ProductRecord, feedbackText: string) => void;
  updateCartQuantity: (productId: string, delta: number) => void;
  removeFromCartPreview: (productId: string) => void;
  toggleWishlistPreview: (productId: string, feedbackText: string) => void;
  showToast: (text: string) => void;
}

const StorePreviewContext = React.createContext<StorePreviewContextValue | null>(
  null
);

const WISHLIST_STORAGE_KEY = "pp_preview_wishlist_v1";
const REDUCE_MOTION_STORAGE_KEY = "pp_reduce_motion_v1";
const PREVIEW_STORAGE_EVENT = "pp-preview-storage-change";
const EMPTY_WISHLIST: string[] = [];

let cachedWishlistRaw: string | null = null;
let cachedWishlistList: string[] = EMPTY_WISHLIST;

function subscribeStorage(callback: () => void) {
  window.addEventListener(PREVIEW_STORAGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(PREVIEW_STORAGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getWishlistSnapshot(): string[] {
  try {
    const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (raw === cachedWishlistRaw) return cachedWishlistList;
    cachedWishlistRaw = raw;
    if (!raw) {
      cachedWishlistList = EMPTY_WISHLIST;
      return cachedWishlistList;
    }
    const parsed: unknown = JSON.parse(raw);
    cachedWishlistList = Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string")
      : EMPTY_WISHLIST;
    return cachedWishlistList;
  } catch {
    return EMPTY_WISHLIST;
  }
}

function getReduceMotionSnapshot(): boolean {
  try {
    return window.localStorage.getItem(REDUCE_MOTION_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function StorePreviewProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [cartItems, setCartItems] = React.useState<PreviewCartItem[]>([]);
  const [isCartOpen, setCartOpen] = React.useState(false);
  const [isWishlistOpen, setWishlistOpen] = React.useState(false);
  const [isSearchOpen, setSearchOpen] = React.useState(false);
  const [toast, setToast] = React.useState<ToastMessage | null>(null);

  const wishlistIds = React.useSyncExternalStore(
    subscribeStorage,
    getWishlistSnapshot,
    () => EMPTY_WISHLIST
  );

  const reduceMotion = React.useSyncExternalStore(
    subscribeStorage,
    getReduceMotionSnapshot,
    () => false
  );

  React.useEffect(() => {
    document.documentElement.dataset.reduceMotion = reduceMotion
      ? "true"
      : "false";
  }, [reduceMotion]);

  const showToast = React.useCallback((text: string) => {
    const id = Date.now();
    setToast({ id, text });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3600);
  }, []);

  const toggleReduceMotion = React.useCallback(() => {
    const next = !getReduceMotionSnapshot();
    try {
      window.localStorage.setItem(REDUCE_MOTION_STORAGE_KEY, String(next));
    } catch {
      // Ignore storage write errors
    }
    window.dispatchEvent(new Event(PREVIEW_STORAGE_EVENT));
  }, []);

  const addToCartPreview = React.useCallback(
    (product: ProductRecord, feedbackText: string) => {
      setCartItems((prev) => {
        const existing = prev.find((item) => item.product.id === product.id);
        if (existing) {
          return prev.map((item) =>
            item.product.id === product.id
              ? { ...item, quantity: Math.min(10, item.quantity + 1) }
              : item
          );
        }
        return [...prev, { product, quantity: 1 }];
      });
      showToast(feedbackText);
    },
    [showToast]
  );

  const updateCartQuantity = React.useCallback(
    (productId: string, delta: number) => {
      setCartItems((prev) =>
        prev
          .map((item) =>
            item.product.id === productId
              ? {
                  ...item,
                  quantity: Math.max(0, Math.min(10, item.quantity + delta)),
                }
              : item
          )
          .filter((item) => item.quantity > 0)
      );
    },
    []
  );

  const removeFromCartPreview = React.useCallback((productId: string) => {
    setCartItems((prev) =>
      prev.filter((item) => item.product.id !== productId)
    );
  }, []);

  const toggleWishlistPreview = React.useCallback(
    (productId: string, feedbackText: string) => {
      const current = getWishlistSnapshot();
      const exists = current.includes(productId);
      const next = exists
        ? current.filter((id) => id !== productId)
        : [...current, productId];
      try {
        window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      window.dispatchEvent(new Event(PREVIEW_STORAGE_EVENT));
      showToast(feedbackText);
    },
    [showToast]
  );

  const cartCount = React.useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const value = React.useMemo<StorePreviewContextValue>(
    () => ({
      cartItems,
      wishlistIds,
      cartCount,
      wishlistCount: wishlistIds.length,
      isCartOpen,
      isWishlistOpen,
      isSearchOpen,
      reduceMotion,
      setCartOpen,
      setWishlistOpen,
      setSearchOpen,
      toggleReduceMotion,
      addToCartPreview,
      updateCartQuantity,
      removeFromCartPreview,
      toggleWishlistPreview,
      showToast,
    }),
    [
      cartItems,
      wishlistIds,
      cartCount,
      isCartOpen,
      isWishlistOpen,
      isSearchOpen,
      reduceMotion,
      toggleReduceMotion,
      addToCartPreview,
      updateCartQuantity,
      removeFromCartPreview,
      toggleWishlistPreview,
      showToast,
    ]
  );

  return (
    <StorePreviewContext.Provider value={value}>
      {children}
      {/* Spec 2.3 Toast: bottom-centre on mobile, top-right on desktop, brown fill */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed z-50 bottom-20 left-1/2 -translate-x-1/2 md:bottom-auto md:top-24 md:right-6 md:left-auto md:translate-x-0"
      >
        {toast && (
          <div className="pointer-events-auto rounded-full bg-brown-900 text-ivory-100 px-5 py-3 text-sm font-medium shadow-lift border border-gold-500/40 whitespace-nowrap">
            {toast.text}
          </div>
        )}
      </div>
    </StorePreviewContext.Provider>
  );
}

export function useStorePreview() {
  const ctx = React.useContext(StorePreviewContext);
  if (!ctx) {
    throw new Error("useStorePreview must be used within StorePreviewProvider");
  }
  return ctx;
}
