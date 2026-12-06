import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface PlaceholderCardProps {
  label: string;
  hint: string;
  dark?: boolean;
  className?: string;
}

/**
 * Spec Section 6 & 13: Clearly labelled placeholder card for unconfirmed
 * brand data (never filled with plausible-sounding copy).
 */
export function PlaceholderCard({
  label,
  hint,
  dark = false,
  className,
}: PlaceholderCardProps) {
  return (
    <div
      className={cn(
        "rounded-[14px] border border-dashed p-5",
        dark
          ? "border-gold-500/60 bg-forest-700/40 text-ivory-100"
          : "border-gold-500/70 bg-ivory-200/70 text-brown-900",
        className
      )}
    >
      <Badge variant={dark ? "placeholderDark" : "placeholder"}>{label}</Badge>
      <p
        className={cn(
          "mt-2.5 text-sm leading-relaxed",
          dark ? "text-ivory-200/90" : "text-brown-700"
        )}
      >
        {hint}
      </p>
    </div>
  );
}
