"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, ExternalLink, Loader2 } from "lucide-react";
import { useLocale } from "next-intl";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import { Button } from "@/components/ui/button";

export function WhatsAppGlyph({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.82 14.08c-.25.7-1.44 1.34-1.99 1.41-.51.07-1.15.1-1.85-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.27-5.06-4.47-.15-.2-1.21-1.61-1.21-3.07 0-1.46.76-2.18 1.03-2.48.27-.3.59-.37.79-.37h.57c.18 0 .43-.07.67.51.25.6.84 2.06.91 2.21.08.15.13.32.02.52-.1.2-.15.32-.3.5-.15.17-.32.39-.45.52-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.06 1.13 1.01 2.09 1.32 2.39 1.47.3.15.47.12.65-.08.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.73.81 2.03.96.3.15.5.22.57.35.08.12.08.73-.17 1.43z" />
    </svg>
  );
}

function getOrCreateGuestClientKey(): string {
  const key = "pp_guest_client_v1";
  try {
    let existing = window.localStorage.getItem(key);
    if (!existing || existing.length < 8) {
      existing = `g_${Math.random().toString(36).slice(2, 12)}_${Date.now().toString(36)}`;
      window.localStorage.setItem(key, existing);
    }
    return existing;
  } catch {
    return "guest_browser";
  }
}

interface CreatedOrderFeedback {
  sig: string;
  orderNumber: string;
  whatsappUrl: string;
  reused: boolean;
}

export function WhatsAppOrderButton({
  className = "",
  onSuccess,
}: {
  className?: string;
  onSuccess?: () => void;
}) {
  const locale = useLocale() as "en" | "te";
  const {
    cartLines,
    cartItems,
    whatsappSettings,
    pincodeInput,
    pincodeResult,
    showToast,
  } = useStorePreview();

  const [submitting, setSubmitting] = React.useState(false);
  const [errorState, setErrorState] = React.useState<{
    sig: string;
    text: string;
  } | null>(null);
  const [orderFeedbackState, setOrderFeedbackState] =
    React.useState<CreatedOrderFeedback | null>(null);

  const verifiedPincode =
    pincodeResult?.serviceable && pincodeResult.pincode === pincodeInput
      ? pincodeResult.pincode
      : "";

  // Keep a deterministic idempotency token per cart + delivery PIN code state
  const cartSignature = React.useMemo(
    () =>
      cartLines
        .map((l) => `${l.productId}:${l.variantId}:${l.quantity}`)
        .sort()
        .join("|") + `:${locale}:${verifiedPincode}`,
    [cartLines, locale, verifiedPincode]
  );

  const idempotencyRef = React.useRef<{ sig: string; key: string } | null>(null);

  const error = errorState?.sig === cartSignature ? errorState.text : null;
  const orderFeedback =
    orderFeedbackState?.sig === cartSignature ? orderFeedbackState : null;

  const hasBusinessNumber = Boolean(whatsappSettings?.businessNumber);
  const isConfigured = Boolean(
    whatsappSettings?.enabled && hasBusinessNumber
  );

  const hasUnpublishedOrDemoItems = React.useMemo(
    () =>
      cartItems.some(
        (item) =>
          item.product.status !== "published" ||
          Boolean(item.variant.isDemoVariant) ||
          typeof item.variant.pricePaise !== "number" ||
          item.variant.pricePaise <= 0
      ),
    [cartItems]
  );

  const isPincodeVerified = Boolean(verifiedPincode);
  const canPlaceOrder = Boolean(
    isConfigured &&
      cartLines.length > 0 &&
      !hasUnpublishedOrDemoItems &&
      isPincodeVerified
  );

  async function handleOrderViaWhatsApp() {
    if (!canPlaceOrder || !verifiedPincode) return;
    setErrorState(null);

    if (!idempotencyRef.current || idempotencyRef.current.sig !== cartSignature) {
      idempotencyRef.current = {
        sig: cartSignature,
        key: `wa_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`,
      };
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: cartLines.map((l) => ({
            productId: l.productId,
            variantId: l.variantId,
            quantity: l.quantity,
          })),
          pincode: verifiedPincode,
          locale,
          idempotencyKey: idempotencyRef.current.key,
          guestClientKey: getOrCreateGuestClientKey(),
        }),
      });

      const data = (await res.json()) as {
        reused?: boolean;
        order?: {
          orderNumber: string;
          whatsappUrl: string | null;
        };
        error?: string;
      };

      if (!res.ok || !data.order || !data.order.whatsappUrl) {
        setErrorState({
          sig: cartSignature,
          text: data.error ?? "Unable to create WhatsApp order request.",
        });
        return;
      }

      const url = data.order.whatsappUrl;
      setOrderFeedbackState({
        sig: cartSignature,
        orderNumber: data.order.orderNumber,
        whatsappUrl: url,
        reused: Boolean(data.reused),
      });

      window.open(url, "_blank", "noopener,noreferrer");
      showToast(
        locale === "te"
          ? `ఆర్డర్ ${data.order.orderNumber} సిద్ధమైంది — WhatsApp లో పంపండి.`
          : `Order ${data.order.orderNumber} prepared — review and send in WhatsApp.`
      );
      onSuccess?.();
    } catch {
      setErrorState({
        sig: cartSignature,
        text: "Network error preparing your WhatsApp order. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-3">
      {!isConfigured && (
        <div className="rounded-[10px] border border-gold-500/60 bg-ivory-100 px-3.5 py-2.5 text-xs text-brown-700">
          {hasBusinessNumber
            ? locale === "te"
              ? "స్టోర్ సెట్టింగ్స్ లో WhatsApp ఆర్డరింగ్ తాత్కాలికంగా నిలిపివేయబడింది."
              : "WhatsApp ordering is currently paused by the store administrator in Store Settings."
            : locale === "te"
              ? "స్టోర్ నిర్వాహకులు WhatsApp నంబర్ జోడించిన తర్వాత ఆర్డరింగ్ ప్రారంభమవుతుంది."
              : "WhatsApp ordering activates once the store administrator sets a business WhatsApp number in Store Settings."}
        </div>
      )}

      {isConfigured && hasUnpublishedOrDemoItems && (
        <div
          role="alert"
          className="rounded-[10px] border border-spice-600/35 bg-spice-600/10 px-3.5 py-2.5 text-xs text-spice-700"
        >
          {locale === "te"
            ? "ప్రచురించని లేదా డ్రాఫ్ట్ ఉత్పత్తులను ఆర్డర్ చేయడం సాధ్యం కాదు. దయచేసి వాటిని సంచి నుండి తొలగించండి."
            : "Unpublished or draft products cannot be ordered. Please remove them from your bag."}
        </div>
      )}

      {isConfigured && !hasUnpublishedOrDemoItems && !isPincodeVerified && cartLines.length > 0 && (
        <div className="rounded-[10px] border border-ivory-300 bg-ivory-100 px-3.5 py-2.5 text-xs text-brown-700">
          {locale === "te"
            ? "WhatsApp ద్వారా ఆర్డర్ చేయడానికి దయచేసి పై భాగంలో మీ 6-అంకెల పిన్‌కోడ్‌ను (కర్ణాటక, తమిళనాడు లేదా ఆంధ్రప్రదేశ్) తనిఖీ చేయండి."
            : "Check your 6-digit delivery PIN code above (Karnataka, Tamil Nadu, or Andhra Pradesh) to enable ordering."}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[10px] border border-spice-600/35 bg-spice-600/10 px-3.5 py-2.5 text-xs text-spice-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {orderFeedback && (
        <div
          role="status"
          className="rounded-[10px] border border-forest-700/30 bg-forest-100/75 px-3.5 py-3 text-xs text-forest-800 space-y-2"
        >
          <div className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
            <span>
              {locale === "te" ? (
                <>
                  ఆర్డర్ రిఫరెన్స్ <strong>{orderFeedback.orderNumber}</strong> సేవ్ చేయబడింది (నిర్ధారణ కోసం వేచి ఉంది). దయచేసి WhatsApp లో సందేశాన్ని తనిఖీ చేసి పంపండి.
                </>
              ) : (
                <>
                  Order reference <strong>{orderFeedback.orderNumber}</strong> saved (Pending WhatsApp Confirmation). Review your message in WhatsApp and press Send.
                </>
              )}
            </span>
          </div>
          <a
            href={orderFeedback.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-semibold text-forest-800 underline underline-offset-4 hover:text-spice-600"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>
              {locale === "te" ? "WhatsApp ను మళ్లీ తెరవండి" : "Open WhatsApp message"}
            </span>
          </a>
        </div>
      )}

      <Button
        type="button"
        onClick={handleOrderViaWhatsApp}
        disabled={submitting || !canPlaceOrder}
        className={`w-full rounded-full bg-[#167A45] text-ivory-100 hover:bg-[#126237] active:bg-[#126237] h-12 max-sm:h-[52px] ${className}`}
      >
        {submitting ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>
              {locale === "te" ? "ఆర్డర్ సిద్ధం చేస్తోంది…" : "Preparing Order…"}
            </span>
          </>
        ) : (
          <>
            <WhatsAppGlyph className="h-5 w-5" />
            <span>
              {locale === "te" ? "WhatsApp ద్వారా ఆర్డర్ చేయండి" : "Order via WhatsApp"}
            </span>
          </>
        )}
      </Button>
    </div>
  );
}
