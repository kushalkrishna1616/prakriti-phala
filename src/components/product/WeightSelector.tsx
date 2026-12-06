"use client";

import * as React from "react";
import { Check } from "lucide-react";
import type { ProductVariantRecord } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

interface WeightSelectorProps {
  variants: ProductVariantRecord[];
  selectedId: string;
  onChange: (variantId: string) => void;
  compact?: boolean;
  ariaLabel?: string;
}

export function WeightSelector({
  variants,
  selectedId,
  onChange,
  compact = false,
  ariaLabel = "Select pack weight",
}: WeightSelectorProps) {
  if (variants.length === 0) return null;

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="flex flex-wrap items-center gap-1.5"
    >
      {variants.map((variant) => {
        const selected = variant.id === selectedId;
        return (
          <button
            key={variant.id}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={!variant.active}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onChange(variant.id);
            }}
            className={cn(
              "inline-flex items-center justify-center gap-1 rounded-full border font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed",
              compact
                ? "min-h-[34px] px-2.5 text-[11px]"
                : "min-h-[44px] px-4 text-sm",
              selected
                ? "bg-forest-100 border-forest-700 text-forest-800"
                : "bg-ivory-100 border-ivory-300 text-brown-900 hover:border-gold-500"
            )}
          >
            {selected && !compact && (
              <Check className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
            )}
            <span>{variant.label}</span>
          </button>
        );
      })}
    </div>
  );
}
