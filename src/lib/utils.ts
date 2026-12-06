import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/**
 * Formats integer paise into Indian Rupee display (e.g., ₹240).
 * Returns null when price is not yet set on draft items.
 */
export function formatPaiseToINR(pricePaise: number | null | undefined): string | null {
  if (typeof pricePaise !== "number" || !Number.isFinite(pricePaise)) {
    return null;
  }
  return inrFormatter.format(Math.round(pricePaise / 100));
}
