"use client";

import * as React from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface QuantityStepperProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (nextValue: number) => void;
  compact?: boolean;
  label?: string;
}

export function QuantityStepper({
  value,
  min = 1,
  max = 10,
  onChange,
  compact = false,
  label = "Quantity",
}: QuantityStepperProps) {
  return (
    <div
      aria-label={label}
      className={cn(
        "inline-flex items-center rounded-full border border-ivory-300 bg-ivory-200/70",
        compact ? "h-10" : "h-11"
      )}
    >
      <button
        type="button"
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        aria-label={`Decrease ${label}`}
        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-brown-900 hover:bg-ivory-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
      >
        <Minus className="h-3.5 w-3.5 stroke-[1.75]" />
      </button>
      <span
        aria-live="polite"
        className="w-8 text-center text-sm font-semibold text-brown-900 tabular-nums"
      >
        {value}
      </span>
      <button
        type="button"
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        aria-label={`Increase ${label}`}
        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-brown-900 hover:bg-ivory-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
      >
        <Plus className="h-3.5 w-3.5 stroke-[1.75]" />
      </button>
    </div>
  );
}
