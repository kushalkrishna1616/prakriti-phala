"use client";

import * as React from "react";
import {
  type CartLineInput,
  computeDemoCartSubtotalPaise,
  getDefaultVariant,
  getVariantById,
} from "@/lib/catalog/pricing";
import type { ProductRecord, ProductVariantRecord } from "@/lib/catalog/types";

export interface ResolvedCartItem {
  product: ProductRecord;
  variant: ProductVariantRecord;
  quantity: number;
  lineDemoTotalPaise: number | null;
}

interface ToastMessage {
  id: number;
  text: string;
}

interface StorePreviewContextValue {
  catalogProducts: ProductRecord[];
  cartLines: CartLineInput[];
  cartItems: ResolvedCartItem[];
  wishlistIds: string[];
  cartCount: number;
  wishlistCount: number;
  demoSubtotalPaise: number;
  isCartOpen: boolean;
  isWishlistOpen: boolean;
  isSearchOpen: boolean;
  quickViewProduct: ProductRecord | null;
  reduceMotion: boolean;
  setCartOpen: (open: boolean) => void;
  setWishlistOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  openQuickView: (product: ProductRecord) => void;
  closeQuickView: () => void;
  toggleReduceMotion: () => void;
  addToCartPreview: (
    product: ProductRecord,
    feedbackText: string,
    variantId?: string,
    quantity?: number
  ) => void;
  updateCartQuantity: (
    productId: string,
    variantId: string,
    delta: number
  ) => void;
  updateCartVariant: (
    productId: string,
    oldVariantId: string,
    newVariantId: string
  ) => void;
  removeFromCartPreview: (productId: string, variantId: string) => void;
  clearCartPreview: () => void;
  toggleWishlistPreview: (productId: string, feedbackText: string) => void;
  moveWishlistToCart: (product: ProductRecord, feedbackText: string) => void;
  showToast: (text: string) => void;
}

const StorePreviewContext = React.createContext<StorePreviewContextValue | null>(
  null
);

const CART_STORAGE_KEY = "pp_preview_cart_v2";
const WISHLIST_STORAGE_KEY = "pp_preview_wishlist_v1";
const REDUCE_MOTION_STORAGE_KEY = "pp_reduce_motion_v1";
const PREVIEW_STORAGE_EVENT = "pp-preview-storage-change";

const EMPTY_CART: CartLineInput[] = [];
const EMPTY_WISHLIST: string[] = [];

let cachedCartRaw: string | null = null;
let cachedCartList: CartLineInput[] = EMPTY_CART;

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

function getCartSnapshot(): CartLineInput[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw === cachedCartRaw) return cachedCartList;
    cachedCartRaw = raw;
    if (!raw) {
      cachedCartList = EMPTY_CART;
      return cachedCartList;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedCartList = EMPTY_CART;
      return cachedCartList;
    }
    cachedCartList = parsed.filter(
      (x): x is CartLineInput =>
        typeof x === "object" &&
        x !== null &&
        typeof (x as CartLineInput).productId === "string" &&
        typeof (x as CartLineInput).variantId === "string" &&
        typeof (x as CartLineInput).quantity === "number"
    );
    return cachedCartList;
  } catch {
    return EMPTY_CART;
  }
}

function writeCartSnapshot(lines: CartLineInput[]) {
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new Event(PREVIEW_STORAGE_EVENT));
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

function writeWishlistSnapshot(ids: string[]) {
  try {
    window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new Event(PREVIEW_STORAGE_EVENT));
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
  products = [],
}: {
  children: React.ReactNode;
  products?: ProductRecord[];
}) {
  const [isCartOpen, setCartOpen] = React.useState(false);
  const [isWishlistOpen, setWishlistOpen] = React.useState(false);
  const [isSearchOpen, setSearchOpen] = React.useState(false);
  const [quickViewProduct, setQuickViewProduct] =
    React.useState<ProductRecord | null>(null);
  const [toast, setToast] = React.useState<ToastMessage | null>(null);

  const cartLines = React.useSyncExternalStore(
    subscribeStorage,
    getCartSnapshot,
    () => EMPTY_CART
  );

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

  const openQuickView = React.useCallback((product: ProductRecord) => {
    setQuickViewProduct(product);
  }, []);

  const closeQuickView = React.useCallback(() => {
    setQuickViewProduct(null);
  }, []);

  const addToCartPreview = React.useCallback(
    (
      product: ProductRecord,
      feedbackText: string,
      variantId?: string,
      quantity = 1
    ) => {
      const targetVariant =
        getVariantById(product, variantId) ?? getDefaultVariant(product);
      if (!targetVariant) return;

      const current = getCartSnapshot();
      const existing = current.find(
        (line) =>
          line.productId === product.id && line.variantId === targetVariant.id
      );

      const safeDelta = Math.max(1, Math.min(10, Math.floor(quantity)));
      const next = existing
        ? current.map((line) =>
            line.productId === product.id && line.variantId === targetVariant.id
              ? { ...line, quantity: Math.min(10, line.quantity + safeDelta) }
              : line
          )
        : [
            ...current,
            {
              productId: product.id,
              variantId: targetVariant.id,
              quantity: safeDelta,
            },
          ];

      writeCartSnapshot(next);
      showToast(feedbackText);
    },
    [showToast]
  );

  const updateCartQuantity = React.useCallback(
    (productId: string, variantId: string, delta: number) => {
      const current = getCartSnapshot();
      const next = current
        .map((line) =>
          line.productId === productId && line.variantId === variantId
            ? {
                ...line,
                quantity: Math.max(0, Math.min(10, line.quantity + delta)),
              }
            : line
        )
        .filter((line) => line.quantity > 0);
      writeCartSnapshot(next);
    },
    []
  );

  const updateCartVariant = React.useCallback(
    (productId: string, oldVariantId: string, newVariantId: string) => {
      if (oldVariantId === newVariantId) return;
      const current = getCartSnapshot();
      const oldLine = current.find(
        (l) => l.productId === productId && l.variantId === oldVariantId
      );
      if (!oldLine) return;

      const duplicateTarget = current.find(
        (l) => l.productId === productId && l.variantId === newVariantId
      );

      const next = duplicateTarget
        ? current
            .filter(
              (l) =>
                !(l.productId === productId && l.variantId === oldVariantId)
            )
            .map((l) =>
              l.productId === productId && l.variantId === newVariantId
                ? {
                    ...l,
                    quantity: Math.min(10, l.quantity + oldLine.quantity),
                  }
                : l
            )
        : current.map((l) =>
            l.productId === productId && l.variantId === oldVariantId
              ? { ...l, variantId: newVariantId }
              : l
          );

      writeCartSnapshot(next);
    },
    []
  );

  const removeFromCartPreview = React.useCallback(
    (productId: string, variantId: string) => {
      const current = getCartSnapshot();
      const next = current.filter(
        (line) =>
          !(line.productId === productId && line.variantId === variantId)
      );
      writeCartSnapshot(next);
    },
    []
  );

  const clearCartPreview = React.useCallback(() => {
    writeCartSnapshot([]);
  }, []);

  const toggleWishlistPreview = React.useCallback(
    (productId: string, feedbackText: string) => {
      const current = getWishlistSnapshot();
      const exists = current.includes(productId);
      const next = exists
        ? current.filter((id) => id !== productId)
        : [...current, productId];
      writeWishlistSnapshot(next);
      showToast(feedbackText);
    },
    [showToast]
  );

  const moveWishlistToCart = React.useCallback(
    (product: ProductRecord, feedbackText: string) => {
      const defaultVariant = getDefaultVariant(product);
      if (defaultVariant) {
        const currentCart = getCartSnapshot();
        const existing = currentCart.find(
          (l) =>
            l.productId === product.id && l.variantId === defaultVariant.id
        );
        const nextCart = existing
          ? currentCart.map((l) =>
              l.productId === product.id && l.variantId === defaultVariant.id
                ? { ...l, quantity: Math.min(10, l.quantity + 1) }
                : l
            )
          : [
              ...currentCart,
              {
                productId: product.id,
                variantId: defaultVariant.id,
                quantity: 1,
              },
            ];
        writeCartSnapshot(nextCart);
      }

      const currentWishlist = getWishlistSnapshot();
      if (currentWishlist.includes(product.id)) {
        writeWishlistSnapshot(
          currentWishlist.filter((id) => id !== product.id)
        );
      }
      showToast(feedbackText);
    },
    [showToast]
  );

  const cartItems = React.useMemo<ResolvedCartItem[]>(() => {
    const productMap = new Map(products.map((p) => [p.id, p]));
    const resolved: ResolvedCartItem[] = [];

    for (const line of cartLines) {
      const product =
        productMap.get(line.productId) ??
        products.find((p) => p.slug === line.productId || p.id === line.productId);
      if (!product) continue;
      const variant = getVariantById(product, line.variantId);
      if (!variant) continue;
      resolved.push({
        product,
        variant,
        quantity: line.quantity,
        lineDemoTotalPaise:
          typeof variant.pricePaise === "number"
            ? variant.pricePaise * line.quantity
            : null,
      });
    }

    return resolved;
  }, [cartLines, products]);

  const demoSubtotalPaise = React.useMemo(
    () => computeDemoCartSubtotalPaise(cartLines, products),
    [cartLines, products]
  );

  const cartCount = React.useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const value = React.useMemo<StorePreviewContextValue>(
    () => ({
      catalogProducts: products,
      cartLines,
      cartItems,
      wishlistIds,
      cartCount,
      wishlistCount: wishlistIds.length,
      demoSubtotalPaise,
      isCartOpen,
      isWishlistOpen,
      isSearchOpen,
      quickViewProduct,
      reduceMotion,
      setCartOpen,
      setWishlistOpen,
      setSearchOpen,
      openQuickView,
      closeQuickView,
      toggleReduceMotion,
      addToCartPreview,
      updateCartQuantity,
      updateCartVariant,
      removeFromCartPreview,
      clearCartPreview,
      toggleWishlistPreview,
      moveWishlistToCart,
      showToast,
    }),
    [
      products,
      cartLines,
      cartItems,
      wishlistIds,
      cartCount,
      demoSubtotalPaise,
      isCartOpen,
      isWishlistOpen,
      isSearchOpen,
      quickViewProduct,
      reduceMotion,
      openQuickView,
      closeQuickView,
      toggleReduceMotion,
      addToCartPreview,
      updateCartQuantity,
      updateCartVariant,
      removeFromCartPreview,
      clearCartPreview,
      toggleWishlistPreview,
      moveWishlistToCart,
      showToast,
    ]
  );

  return (
    <StorePreviewContext.Provider value={value}>
      {children}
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
