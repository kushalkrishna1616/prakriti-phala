"use client";

import * as React from "react";
import { ExternalLink } from "lucide-react";
import { WhatsAppGlyph } from "@/components/commerce/WhatsAppOrderButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  buildWhatsAppClickToChatUrl,
  buildWhatsAppOrderMessage,
  normalizeWhatsAppNumber,
} from "@/lib/whatsapp/order-message";

export interface AdminWhatsAppConfig {
  enabled: boolean;
  businessNumber: string | null;
  orderExpiryHours: number;
  greetingEn: string;
  greetingTe: string;
  closingEn: string;
  closingTe: string;
}

export function AdminWhatsAppSettingsCard({
  value,
  onChange,
}: {
  value: AdminWhatsAppConfig;
  onChange: (next: AdminWhatsAppConfig) => void;
}) {
  const [previewLocale, setPreviewLocale] = React.useState<"en" | "te">("en");

  const normalizedDigits = normalizeWhatsAppNumber(value.businessNumber);

  const previewText = buildWhatsAppOrderMessage({
    orderNumber: "PP-0001",
    locale: previewLocale,
    lines: [
      {
        nameEn: "Munaga Podi",
        nameTe: "మునగ పొడి",
        variantLabel: "100g",
        quantity: 2,
        subtotalPaise: 16000,
      },
    ],
    subtotalPaise: 16000,
    deliveryConfirmed: false,
    config: value,
  });

  const testUrl = normalizedDigits
    ? buildWhatsAppClickToChatUrl(normalizedDigits, previewText)
    : null;

  return (
    <div className="rounded-[14px] border border-ivory-300 bg-ivory-100 p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ivory-300 pb-3">
        <div className="flex items-center gap-2">
          <WhatsAppGlyph className="h-5 w-5 text-[#167A45]" />
          <h2 className="font-display text-xl font-semibold text-brown-900">
            WhatsApp Ordering Configuration
          </h2>
        </div>

        <label
          className={`inline-flex items-center gap-2.5 rounded-full border px-3.5 py-1.5 text-sm font-medium cursor-pointer transition-colors ${
            value.enabled
              ? "border-[#167A45]/40 bg-[#167A45]/10 text-[#126237]"
              : "border-gold-500/60 bg-ivory-200 text-brown-900"
          }`}
        >
          <input
            type="checkbox"
            checked={value.enabled}
            onChange={(e) => onChange({ ...value, enabled: e.target.checked })}
            className="h-4 w-4 accent-[#167A45]"
          />
          <span>
            {value.enabled ? "WhatsApp Ordering Active" : "Enable WhatsApp Ordering"}
          </span>
        </label>
      </div>

      {normalizedDigits && !value.enabled && (
        <div className="rounded-[10px] border border-gold-500/70 bg-ivory-200/85 px-4 py-2.5 text-xs text-brown-900">
          Business number <strong>{normalizedDigits}</strong> is entered, but ordering is currently <strong>OFF</strong>. Turn on <strong>Enable WhatsApp Ordering</strong> above and click Save to activate customer orders.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
            Business WhatsApp Number (With Country Code)
          </label>
          <Input
            value={value.businessNumber ?? ""}
            onChange={(e) => {
              const raw = e.target.value;
              const hadValidNumber = Boolean(normalizedDigits);
              const nextValidNumber = Boolean(normalizeWhatsAppNumber(raw));
              onChange({
                ...value,
                businessNumber: raw || null,
                // Auto-enable on initial valid number entry so saving immediately activates ordering
                enabled:
                  !hadValidNumber && nextValidNumber ? true : value.enabled,
              });
            }}
            placeholder="e.g. 9198XXXXXXXX (digits only)"
          />
          <p className="text-xs text-brown-700">
            Enter 10-digit Indian mobile (e.g. 98XXXXXXXX) or with +91 / 91. Normalized automatically and saved in MongoDB settings.
          </p>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
            Unconfirmed Order Expiry (Hours)
          </label>
          <Input
            type="number"
            min={1}
            max={720}
            value={value.orderExpiryHours}
            onChange={(e) =>
              onChange({
                ...value,
                orderExpiryHours: Number.parseInt(e.target.value || "48", 10) || 48,
              })
            }
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
            Order Greeting (English)
          </label>
          <textarea
            rows={2}
            value={value.greetingEn}
            onChange={(e) => onChange({ ...value, greetingEn: e.target.value })}
            className="w-full rounded-[8px] border border-ivory-300 bg-ivory-200 p-2.5 text-sm"
          />
        </div>
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
            Order Greeting (Telugu)
          </label>
          <textarea
            rows={2}
            value={value.greetingTe}
            onChange={(e) => onChange({ ...value, greetingTe: e.target.value })}
            className="w-full rounded-[8px] border border-ivory-300 bg-ivory-200 p-2.5 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
            Closing Message (English)
          </label>
          <textarea
            rows={3}
            value={value.closingEn}
            onChange={(e) => onChange({ ...value, closingEn: e.target.value })}
            className="w-full rounded-[8px] border border-ivory-300 bg-ivory-200 p-2.5 text-sm"
          />
        </div>
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
            Closing Message (Telugu)
          </label>
          <textarea
            rows={3}
            value={value.closingTe}
            onChange={(e) => onChange({ ...value, closingTe: e.target.value })}
            className="w-full rounded-[8px] border border-ivory-300 bg-ivory-200 p-2.5 text-sm"
          />
        </div>
      </div>

      {/* Live Preview + Test Link */}
      <div className="rounded-[12px] border border-ivory-300 bg-ivory-200/55 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-forest-700">
            Sample Message Preview (Illustrative Example Only)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewLocale("en")}
              className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                previewLocale === "en"
                  ? "bg-forest-700 text-ivory-100"
                  : "bg-ivory-100 text-brown-900 border border-ivory-300"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setPreviewLocale("te")}
              className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                previewLocale === "te"
                  ? "bg-forest-700 text-ivory-100"
                  : "bg-ivory-100 text-brown-900 border border-ivory-300"
              }`}
            >
              తెలుగు
            </button>
          </div>
        </div>

        <pre className="whitespace-pre-wrap rounded-[10px] border border-ivory-300 bg-ivory-100 p-3.5 text-xs text-brown-900 font-sans">
          {previewText}
        </pre>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-brown-700">
            {normalizedDigits
              ? `Active WhatsApp link target: wa.me/${normalizedDigits}`
              : "Enter a valid number (8–15 digits with country code) to test."}
          </span>
          {testUrl ? (
            <Button asChild type="button" variant="secondary" size="sm">
              <a href={testUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Test WhatsApp Link</span>
              </a>
            </Button>
          ) : (
            <Button type="button" variant="secondary" size="sm" disabled>
              Test WhatsApp Link
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
