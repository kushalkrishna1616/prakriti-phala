import * as React from "react";
import { cn } from "@/lib/utils";

interface BrandSealProps {
  className?: string;
  size?: number;
  variant?: "goldOnForest" | "ivoryOnForest" | "forestOnIvory";
}

/**
 * Compact circular seal: single stylised leaf-over-bowl glyph.
 * Leaf formed from two overlapping arcs; bowl is one curved line.
 */
export function BrandSeal({
  className,
  size = 40,
  variant = "goldOnForest",
}: BrandSealProps) {
  const bg =
    variant === "forestOnIvory" ? "#F7F2E5" : "#345237";
  const stroke =
    variant === "ivoryOnForest"
      ? "#F7F2E5"
      : variant === "forestOnIvory"
        ? "#345237"
        : "#B88A44";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="22.5" fill={bg} stroke={stroke} strokeWidth="1.25" />
      <circle
        cx="24"
        cy="24"
        r="19.5"
        stroke={stroke}
        strokeWidth="0.75"
        strokeDasharray="1.5 2.5"
        opacity="0.7"
      />
      {/* Leaf formed from two overlapping arcs */}
      <path
        d="M24 12C19.5 14.2 18.2 19.4 24 23.2C29.8 19.4 28.5 14.2 24 12Z"
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M24 13.5V22.5"
        stroke={stroke}
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      {/* Bowl as one calm curved line */}
      <path
        d="M13.5 26.5C15 32.2 19 35 24 35C29 35 33 32.2 34.5 26.5"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface PrakritiLogoProps {
  tone?: "forestOnIvory" | "ivoryOnForest";
  showSeal?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * Primary brand lockup per Spec 1.1:
 * ప్రకృతి ఫల in Noto Serif Telugu SemiBold, with PRAKRITI PHALA beneath
 * in widely tracked small caps (Fraunces, +0.18em).
 */
export function PrakritiLogo({
  tone = "forestOnIvory",
  showSeal = true,
  compact = false,
  className,
}: PrakritiLogoProps) {
  const textColor =
    tone === "ivoryOnForest" ? "text-ivory-100" : "text-forest-700";
  const subTextColor =
    tone === "ivoryOnForest" ? "text-ivory-200/90" : "text-brown-900";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 min-w-[120px] select-none",
        className
      )}
    >
      {showSeal && (
        <BrandSeal
          size={compact ? 34 : 40}
          variant={tone === "ivoryOnForest" ? "goldOnForest" : "goldOnForest"}
        />
      )}
      <span className="flex flex-col leading-none">
        <span
          lang="te"
          className={cn(
            "te-display font-semibold tracking-normal",
            compact ? "text-[16px]" : "text-[19px]",
            textColor
          )}
        >
          ప్రకృతి ఫల
        </span>
        <span
          className={cn(
            "font-display uppercase tracking-[0.18em] mt-0.5",
            compact ? "text-[9.5px]" : "text-[10.5px]",
            subTextColor
          )}
        >
          Prakriti Phala
        </span>
      </span>
    </span>
  );
}
