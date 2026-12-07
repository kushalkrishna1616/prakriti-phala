"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Loader2, MapPin, RotateCw } from "lucide-react";
import { useLocale } from "next-intl";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function PincodeChecker({
  compact = false,
  className = "",
}: {
  compact?: boolean;
  className?: string;
}) {
  const locale = useLocale() as "en" | "te";
  const {
    pincodeInput,
    pincodeResult,
    pincodeChecking,
    pincodeLookupError,
    setDeliveryPincodeInput,
    checkDeliveryPincodeNow,
  } = useStorePreview();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await checkDeliveryPincodeNow();
  }

  return (
    <div className={className}>
      <form onSubmit={handleSubmit} className="space-y-2">
        <label
          htmlFor={compact ? "pp-pincode-compact" : "pp-pincode-input"}
          className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
        >
          <MapPin className="h-3.5 w-3.5 stroke-[1.5]" />
          <span>
            {locale === "te"
              ? "డెలివరీ పిన్‌కోడ్ తనిఖీ (KA, TN & AP)"
              : "Delivery PIN Code (KA, TN & AP)"}
          </span>
        </label>

        <div className="flex items-center gap-2">
          <Input
            id={compact ? "pp-pincode-compact" : "pp-pincode-input"}
            value={pincodeInput}
            onChange={(e) => setDeliveryPincodeInput(e.target.value)}
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={6}
            placeholder="560071"
            className="h-11 bg-ivory-100"
          />
          <Button
            type="submit"
            variant="secondary"
            size="sm"
            disabled={pincodeChecking}
          >
            {pincodeChecking ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : locale === "te" ? (
              "తనిఖీ"
            ) : (
              "Check"
            )}
          </Button>
        </div>

        {pincodeLookupError && (
          <div
            role="alert"
            className="flex items-start justify-between gap-2 rounded-[10px] border border-gold-500/70 bg-ivory-100 px-3 py-2 text-xs text-brown-900"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-ink" />
              <span>
                {locale === "te"
                  ? "పిన్‌కోడ్ తనిఖీ చేయలేకపోయాము. దయచేసి మళ్లీ ప్రయత్నించండి."
                  : pincodeLookupError}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void checkDeliveryPincodeNow()}
              className="inline-flex shrink-0 items-center gap-1 font-semibold text-forest-700 underline cursor-pointer"
            >
              <RotateCw className="h-3 w-3" />
              <span>{locale === "te" ? "మళ్లీ" : "Retry"}</span>
            </button>
          </div>
        )}

        {!pincodeLookupError && pincodeResult && (
          <div
            role="status"
            className={`flex items-start gap-2 rounded-[10px] border px-3 py-2 text-xs ${
              pincodeResult.status === "serviceable"
                ? "border-[#167A45]/35 bg-[#167A45]/10 text-[#126237]"
                : "border-spice-600/40 bg-spice-600/10 text-spice-700"
            }`}
          >
            {pincodeResult.status === "serviceable" ? (
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#167A45]" />
            ) : (
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-spice-700" />
            )}
            <span>
              {locale === "te"
                ? pincodeResult.messageTe
                : pincodeResult.messageEn}
            </span>
          </div>
        )}
      </form>
    </div>
  );
}
