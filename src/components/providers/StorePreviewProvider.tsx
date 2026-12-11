"use client";

import * as React from "react";
import { signOut } from "next-auth/react";
import type { AuthenticatedAccount } from "@/lib/auth/rbac";
import {
  type CartLineInput,
  computeDemoCartSubtotalPaise,
  getDefaultVariant,
  getVariantById,
} from "@/lib/catalog/pricing";
import type {
  CategoryRecord,
  ProductRecord,
  ProductVariantRecord,
} from "@/lib/catalog/types";
import type { WhatsAppPublicSettings } from "@/lib/orders/whatsapp-order-service";
import {
  sanitizePincodeInput,
  type PincodeLookupResult,
} from "@/lib/shipping/pincode";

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

interface CartApiResponse {
  lines?: CartLineInput[];
  subtotalPaise?: number;
  notices?: Array<{ message: string }>;
  error?: string;
}

interface StorePreviewContextValue {
  catalogProducts: ProductRecord[];
  catalogCategories: CategoryRecord[];
  whatsappSettings: WhatsAppPublicSettings | null;
  currentUser: AuthenticatedAccount | null;
  cartLines: CartLineInput[];
  cartItems: ResolvedCartItem[];
  wishlistIds: string[];
  cartCount: number;
  wishlistCount: number;
  demoSubtotalPaise: number;
  pincodeInput: string;
  pincodeResult: PincodeLookupResult | null;
  pincodeChecking: boolean;
  pincodeLookupError: string | null;
  setDeliveryPincodeInput: (raw: string) => void;
  checkDeliveryPincodeNow: (rawOverride?: string) => Promise<PincodeLookupResult | null>;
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
  logoutAccount: () => Promise<void>;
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

function computeNextAddLines(
  current: CartLineInput[],
  productId: string,
  variantId: string,
  safeDelta: number
): CartLineInput[] {
  const existing = current.find(
    (line) => line.productId === productId && line.variantId === variantId
  );
  return existing
    ? current.map((line) =>
      line.productId === productId && line.variantId === variantId
        ? { ...line, quantity: Math.min(10, line.quantity + safeDelta) }
        : line
    )
    : [...current, { productId, variantId, quantity: safeDelta }];
}

function computeNextVariantLines(
  current: CartLineInput[],
  productId: string,
  oldVariantId: string,
  newVariantId: string
): CartLineInput[] {
  const oldLine = current.find(
    (l) => l.productId === productId && l.variantId === oldVariantId
  );
  if (!oldLine) return current;

  const duplicateTarget = current.find(
    (l) => l.productId === productId && l.variantId === newVariantId
  );

  return duplicateTarget
    ? current
      .filter(
        (l) => !(l.productId === productId && l.variantId === oldVariantId)
      )
      .map((l) =>
        l.productId === productId && l.variantId === newVariantId
          ? { ...l, quantity: Math.min(10, l.quantity + oldLine.quantity) }
          : l
      )
    : current.map((l) =>
      l.productId === productId && l.variantId === oldVariantId
        ? { ...l, variantId: newVariantId }
        : l
    );
}

export function StorePreviewProvider({
  children,
  products = [],
  categories = [],
  whatsappSettings = null,
  initialUser = null,
  initialServerCart = null,
  initialServerWishlist = null,
}: {
  children: React.ReactNode;
  products?: ProductRecord[];
  categories?: CategoryRecord[];
  whatsappSettings?: WhatsAppPublicSettings | null;
  initialUser?: AuthenticatedAccount | null;
  initialServerCart?: { lines: CartLineInput[]; subtotalPaise: number } | null;
  initialServerWishlist?: string[] | null;
}) {
  const [signedOut, setSignedOut] = React.useState(false);
  const currentUser = signedOut ? null : initialUser;

  const [pincodeInput, setPincodeInputState] = React.useState("");
  const [pincodeResult, setPincodeResult] =
    React.useState<PincodeLookupResult | null>(null);
  const [pincodeChecking, setPincodeChecking] = React.useState(false);
  const [pincodeLookupError, setPincodeLookupError] = React.useState<
    string | null
  >(null);

  const setDeliveryPincodeInput = React.useCallback((raw: string) => {
    setPincodeInputState(sanitizePincodeInput(raw));
    setPincodeResult(null);
    setPincodeLookupError(null);
  }, []);

  const checkDeliveryPincodeNow = React.useCallback(
    async (rawOverride?: string): Promise<PincodeLookupResult | null> => {
      const target = sanitizePincodeInput(
        typeof rawOverride === "string" ? rawOverride : pincodeInput
      );
      setPincodeInputState(target);
      setPincodeLookupError(null);

      if (target.length !== 6 || !/^[1-9]\d{5}$/.test(target)) {
        const invalidRes: PincodeLookupResult = {
          pincode: target,
          validFormat: false,
          exists: false,
          serviceable: false,
          status: "invalid",
          district: null,
          state: null,
          messageEn: "Please enter a valid PIN code.",
          messageTe: "దయచేసి సరైన పిన్‌కోడ్ నమోదు చేయండి.",
        };
        setPincodeResult(invalidRes);
        return invalidRes;
      }

      setPincodeChecking(true);
      try {
        const res = await fetch(
          `/api/shipping/pincode?pincode=${encodeURIComponent(target)}`,
          { cache: "no-store" }
        );
        const data = (await res.json()) as {
          result?: PincodeLookupResult | null;
          error?: string;
        };

        if (res.status === 503 || (!res.ok && !data.result)) {
          setPincodeResult(null);
          setPincodeLookupError(
            data.error ??
              "Unable to verify PIN code right now. Please try again."
          );
          return null;
        }

        if (data.result) {
          setPincodeResult(data.result);
          return data.result;
        }

        setPincodeLookupError("Unable to verify PIN code right now. Please try again.");
        return null;
      } catch {
        setPincodeResult(null);
        setPincodeLookupError(
          "Unable to verify PIN code right now. Please check your connection and try again."
        );
        return null;
      } finally {
        setPincodeChecking(false);
      }
    },
    [pincodeInput]
  );

  const [polledWhatsappSettings, setPolledWhatsappSettings] =
    React.useState<WhatsAppPublicSettings | null>(null);
  const liveWhatsappSettings = polledWhatsappSettings ?? whatsappSettings;

  React.useEffect(() => {
    let active = true;
    async function refreshWhatsAppSettings() {
      try {
        const res = await fetch("/api/settings/whatsapp", {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          whatsapp?: WhatsAppPublicSettings;
        };
        if (active && data.whatsapp) {
          setPolledWhatsappSettings(data.whatsapp);
        }
      } catch {
        // Ignore silent background settings refresh failures
      }
    }
    if (!whatsappSettings) {
      void refreshWhatsAppSettings();
    }
    window.addEventListener("focus", refreshWhatsAppSettings);
    return () => {
      active = false;
      window.removeEventListener("focus", refreshWhatsAppSettings);
    };
  }, [whatsappSettings]);

  const [serverCartLines, setServerCartLines] = React.useState<CartLineInput[]>(
    initialServerCart?.lines ?? EMPTY_CART
  );
  const [serverSubtotalPaise, setServerSubtotalPaise] = React.useState<
    number | null
  >(initialServerCart?.subtotalPaise ?? null);
  const [serverWishlistIds, setServerWishlistIds] = React.useState<string[]>(
    initialServerWishlist ?? EMPTY_WISHLIST
  );

  const [isCartOpen, setCartOpen] = React.useState(false);
  const [isWishlistOpen, setWishlistOpen] = React.useState(false);
  const [isSearchOpen, setSearchOpen] = React.useState(false);
  const [quickViewProduct, setQuickViewProduct] =
    React.useState<ProductRecord | null>(null);
  const [toast, setToast] = React.useState<ToastMessage | null>(null);

  const guestCartLines = React.useSyncExternalStore(
    subscribeStorage,
    getCartSnapshot,
    () => EMPTY_CART
  );

  const guestWishlistIds = React.useSyncExternalStore(
    subscribeStorage,
    getWishlistSnapshot,
    () => EMPTY_WISHLIST
  );

  const reduceMotion = React.useSyncExternalStore(
    subscribeStorage,
    getReduceMotionSnapshot,
    () => false
  );

  const showToast = React.useCallback((text: string) => {
    const id = Date.now();
    setToast({ id, text });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3600);
  }, []);

  // Merge any guest localStorage cart/wishlist cleanly into MongoDB on sign-in
  const lastSyncedUserIdRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    const userId = currentUser?.id ?? null;
    if (!userId) {
      lastSyncedUserIdRef.current = null;
      return;
    }

    const guestCart = getCartSnapshot();
    const guestWishlist = getWishlistSnapshot();
    const alreadySyncedThisSession = lastSyncedUserIdRef.current === userId;

    if (alreadySyncedThisSession && guestCart.length === 0 && guestWishlist.length === 0) {
      return;
    }

    lastSyncedUserIdRef.current = userId;
    let cancelled = false;

    async function syncGuestDataOnLogin() {
      if (guestCart.length > 0) {
        try {
          const res = await fetch("/api/cart/merge", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ lines: guestCart }),
          });
          if (res.ok && !cancelled) {
            const data = (await res.json()) as CartApiResponse;
            writeCartSnapshot([]);
            if (Array.isArray(data.lines)) {
              setServerCartLines(data.lines);
            }
            if (typeof data.subtotalPaise === "number") {
              setServerSubtotalPaise(data.subtotalPaise);
            }
            if (data.notices && data.notices.length > 0) {
              showToast(data.notices[0].message);
            }
          }
        } catch {
          // Leave guest storage intact to retry next mount
        }
      }

      if (guestWishlist.length > 0) {
        try {
          const res = await fetch("/api/wishlist/merge", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productIds: guestWishlist }),
          });
          if (res.ok && !cancelled) {
            const data = (await res.json()) as { productIds?: string[] };
            writeWishlistSnapshot([]);
            if (Array.isArray(data.productIds)) {
              setServerWishlistIds(data.productIds);
            }
          }
        } catch {
          // Leave guest storage intact to retry next mount
        }
      }
    }

    void syncGuestDataOnLogin();

    return () => {
      cancelled = true;
    };
  }, [currentUser?.id, showToast]);

  React.useEffect(() => {
    document.documentElement.dataset.reduceMotion = reduceMotion
      ? "true"
      : "false";
  }, [reduceMotion]);

  const applyServerCartResponse = React.useCallback(
    async (res: Response) => {
      const data = (await res.json()) as CartApiResponse;
      if (!res.ok) {
        showToast(data.error ?? "Unable to update bag.");
        return;
      }
      if (Array.isArray(data.lines)) {
        setServerCartLines(data.lines);
      }
      if (typeof data.subtotalPaise === "number") {
        setServerSubtotalPaise(data.subtotalPaise);
      }
      if (data.notices && data.notices.length > 0) {
        showToast(data.notices[0].message);
      }
    },
    [showToast]
  );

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

      const safeDelta = Math.max(1, Math.min(10, Math.floor(quantity)));

      if (currentUser) {
        setServerCartLines((prev) =>
          computeNextAddLines(prev, product.id, targetVariant.id, safeDelta)
        );
        showToast(feedbackText);
        void fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId: product.id,
            variantId: targetVariant.id,
            quantity: safeDelta,
          }),
        })
          .then(applyServerCartResponse)
          .catch(() => showToast("Unable to sync bag with server."));
        return;
      }

      const next = computeNextAddLines(
        getCartSnapshot(),
        product.id,
        targetVariant.id,
        safeDelta
      );
      writeCartSnapshot(next);
      showToast(feedbackText);
    },
    [currentUser, applyServerCartResponse, showToast]
  );

  const updateCartQuantity = React.useCallback(
    (productId: string, variantId: string, delta: number) => {
      if (currentUser) {
        const currentLine = serverCartLines.find(
          (l) => l.productId === productId && l.variantId === variantId
        );
        if (!currentLine) return;
        const nextQty = Math.max(0, Math.min(10, currentLine.quantity + delta));

        setServerCartLines((prev) =>
          prev
            .map((l) =>
              l.productId === productId && l.variantId === variantId
                ? { ...l, quantity: nextQty }
                : l
            )
            .filter((l) => l.quantity > 0)
        );

        void fetch("/api/cart", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId, variantId, quantity: nextQty }),
        })
          .then(applyServerCartResponse)
          .catch(() => showToast("Unable to update bag quantity."));
        return;
      }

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
    [currentUser, serverCartLines, applyServerCartResponse, showToast]
  );

  const updateCartVariant = React.useCallback(
    (productId: string, oldVariantId: string, newVariantId: string) => {
      if (oldVariantId === newVariantId) return;

      if (currentUser) {
        setServerCartLines((prev) =>
          computeNextVariantLines(prev, productId, oldVariantId, newVariantId)
        );
        void fetch("/api/cart", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId,
            variantId: oldVariantId,
            newVariantId,
          }),
        })
          .then(applyServerCartResponse)
          .catch(() => showToast("Unable to update weight variant."));
        return;
      }

      const next = computeNextVariantLines(
        getCartSnapshot(),
        productId,
        oldVariantId,
        newVariantId
      );
      writeCartSnapshot(next);
    },
    [currentUser, applyServerCartResponse, showToast]
  );

  const removeFromCartPreview = React.useCallback(
    (productId: string, variantId: string) => {
      if (currentUser) {
        setServerCartLines((prev) =>
          prev.filter(
            (l) => !(l.productId === productId && l.variantId === variantId)
          )
        );
        const query = new URLSearchParams({ productId, variantId }).toString();
        void fetch(`/api/cart?${query}`, { method: "DELETE" })
          .then(applyServerCartResponse)
          .catch(() => showToast("Unable to remove item."));
        return;
      }

      const next = getCartSnapshot().filter(
        (line) =>
          !(line.productId === productId && line.variantId === variantId)
      );
      writeCartSnapshot(next);
    },
    [currentUser, applyServerCartResponse, showToast]
  );

  const clearCartPreview = React.useCallback(() => {
    if (currentUser) {
      setServerCartLines([]);
      setServerSubtotalPaise(0);
      void fetch("/api/cart", { method: "DELETE" })
        .then(applyServerCartResponse)
        .catch(() => showToast("Unable to clear bag."));
      return;
    }

    writeCartSnapshot([]);
  }, [currentUser, applyServerCartResponse, showToast]);

  const toggleWishlistPreview = React.useCallback(
    (productId: string, feedbackText: string) => {
      if (currentUser) {
        setServerWishlistIds((prev) =>
          prev.includes(productId)
            ? prev.filter((id) => id !== productId)
            : [...prev, productId]
        );
        showToast(feedbackText);
        void fetch("/api/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId }),
        })
          .then(async (res) => {
            if (!res.ok) return;
            const data = (await res.json()) as { productIds?: string[] };
            if (Array.isArray(data.productIds)) {
              setServerWishlistIds(data.productIds);
            }
          })
          .catch(() => showToast("Unable to sync wishlist."));
        return;
      }

      const current = getWishlistSnapshot();
      const exists = current.includes(productId);
      const next = exists
        ? current.filter((id) => id !== productId)
        : [...current, productId];
      writeWishlistSnapshot(next);
      showToast(feedbackText);
    },
    [currentUser, showToast]
  );

  const moveWishlistToCart = React.useCallback(
    (product: ProductRecord, feedbackText: string) => {
      const defaultVariant = getDefaultVariant(product);

      if (currentUser) {
        if (defaultVariant) {
          addToCartPreview(product, feedbackText, defaultVariant.id, 1);
        }
        setServerWishlistIds((prev) => prev.filter((id) => id !== product.id));
        const query = new URLSearchParams({ productId: product.id }).toString();
        void fetch(`/api/wishlist?${query}`, { method: "DELETE" })
          .then(async (res) => {
            if (!res.ok) return;
            const data = (await res.json()) as { productIds?: string[] };
            if (Array.isArray(data.productIds)) {
              setServerWishlistIds(data.productIds);
            }
          })
          .catch(() => showToast("Unable to update wishlist."));
        return;
      }

      if (defaultVariant) {
        const nextCart = computeNextAddLines(
          getCartSnapshot(),
          product.id,
          defaultVariant.id,
          1
        );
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
    [currentUser, addToCartPreview, showToast]
  );

  const logoutAccount = React.useCallback(async () => {
    await signOut({ redirect: false });
    lastSyncedUserIdRef.current = null;
    setSignedOut(true);
    setServerCartLines(EMPTY_CART);
    setServerWishlistIds(EMPTY_WISHLIST);
    setServerSubtotalPaise(null);
  }, []);

  const cartLines = currentUser ? serverCartLines : guestCartLines;
  const wishlistIds = currentUser ? serverWishlistIds : guestWishlistIds;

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

  const demoSubtotalPaise = React.useMemo(() => {
    if (currentUser && serverSubtotalPaise !== null) {
      return serverSubtotalPaise;
    }
    return computeDemoCartSubtotalPaise(cartLines, products);
  }, [currentUser, serverSubtotalPaise, cartLines, products]);

  const cartCount = React.useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const value = React.useMemo<StorePreviewContextValue>(
    () => ({
      catalogProducts: products,
      catalogCategories: categories,
      whatsappSettings: liveWhatsappSettings,
      currentUser,
      cartLines,
      cartItems,
      wishlistIds,
      cartCount,
      wishlistCount: wishlistIds.length,
      demoSubtotalPaise,
      pincodeInput,
      pincodeResult,
      pincodeChecking,
      pincodeLookupError,
      setDeliveryPincodeInput,
      checkDeliveryPincodeNow,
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
      logoutAccount,
      showToast,
    }),
    [
      products,
      categories,
      liveWhatsappSettings,
      currentUser,
      cartLines,
      cartItems,
      wishlistIds,
      cartCount,
      demoSubtotalPaise,
      pincodeInput,
      pincodeResult,
      pincodeChecking,
      pincodeLookupError,
      setDeliveryPincodeInput,
      checkDeliveryPincodeNow,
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
      logoutAccount,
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
