import * as React from "react";
import { cn, formatPaiseToINR } from "@/lib/utils";

interface PriceDisplayProps {
  amountPaise: number | null | undefined;
  prefix?: string;
  isDemo?: boolean;
  demoLabel?: string;
  placeholderText?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Formats integer paise in ₹ with en-IN grouping and clearly labels
 * development-only demo pricing when active.
 */
export function PriceDisplay({
  amountPaise,
  prefix,
  isDemo = false,
  demoLabel = "Draft",
  placeholderText = "Price to be confirmed",
  size = "md",
  className,
}: PriceDisplayProps) {
  const formatted = formatPaiseToINR(amountPaise);

  const sizeClass =
    size === "lg"
      ? "text-2xl sm:text-3xl font-semibold"
      : size === "sm"
        ? "text-xs font-semibold"
        : "text-sm font-semibold";

  return (
    <span className={cn("inline-flex flex-wrap items-center gap-1.5", className)}>
      <span className={cn("text-brown-900 tabular-nums", sizeClass)}>
        {formatted ? (prefix ? `${prefix} ${formatted}` : formatted) : placeholderText}
      </span>
      {formatted && isDemo && (
        <span className="inline-flex items-center rounded-full border border-dashed border-gold-500 bg-ivory-200/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-gold-ink">
          {demoLabel}
        </span>
      )}
    </span>
  );
}
