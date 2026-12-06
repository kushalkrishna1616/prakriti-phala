import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Spec 1.4: Leaf-vein hairline divider in gold-500.
 */
export function LeafDivider({
  className,
  dark = false,
}: {
  className?: string;
  dark?: boolean;
}) {
  const lineClass = dark ? "bg-gold-500/35" : "bg-gold-500/45";
  const stroke = dark ? "#B88A44" : "#B88A44";

  return (
    <div
      className={cn("flex items-center justify-center gap-4 w-full", className)}
      aria-hidden="true"
    >
      <span className={cn("h-px flex-1 max-w-[140px]", lineClass)} />
      <svg
        width="28"
        height="18"
        viewBox="0 0 28 18"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M2 9C7 3 15 2 26 9C15 16 7 15 2 9Z"
          stroke={stroke}
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M4 9H23M10 9L13 6M15 9L18 12"
          stroke={stroke}
          strokeWidth="1"
          strokeLinecap="round"
        />
      </svg>
      <span className={cn("h-px flex-1 max-w-[140px]", lineClass)} />
    </div>
  );
}

/**
 * Spec 1.4: Kolam-inspired dotted corner ornament (gold hairline dots).
 */
export function KolamCorner({
  className,
  position = "top-right",
}: {
  className?: string;
  position?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
}) {
  const rotation =
    position === "top-right"
      ? "rotate-0"
      : position === "bottom-right"
        ? "rotate-90"
        : position === "bottom-left"
          ? "rotate-180"
          : "-rotate-90";

  return (
    <svg
      width="44"
      height="44"
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("pointer-events-none opacity-65", rotation, className)}
      aria-hidden="true"
    >
      <path
        d="M8 6H38V36"
        stroke="#B88A44"
        strokeWidth="1"
        strokeDasharray="2 4"
      />
      <circle cx="38" cy="6" r="2" fill="#B88A44" />
      <circle cx="28" cy="12" r="1.5" fill="#B88A44" />
      <circle cx="32" cy="18" r="1.5" fill="#B88A44" />
      <circle cx="22" cy="6" r="1.2" fill="#B88A44" />
    </svg>
  );
}

/**
 * Spec 1.4 / 3.3: Hand-torn paper edge SVG transition between forest & ivory sections.
 */
export function TornPaperEdge({
  fill = "#F7F2E5",
  className,
}: {
  fill?: string;
  className?: string;
}) {
  return (
    <div
      className={cn("w-full overflow-hidden leading-none select-none", className)}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-7 md:h-9 block"
        preserveAspectRatio="none"
      >
        <path
          d="M0 24L48 18L96 23L144 14L192 20L240 16L288 24L336 17L384 21L432 13L480 22L528 16L576 23L624 15L672 20L720 12L768 19L816 14L864 22L912 15L960 21L1008 13L1056 19L1104 14L1152 22L1200 16L1248 21L1296 14L1344 19L1392 15L1440 21V36H0V24Z"
          fill={fill}
        />
      </svg>
    </div>
  );
}
