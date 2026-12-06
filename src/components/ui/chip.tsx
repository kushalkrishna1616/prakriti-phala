import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

export function Chip({
  selected = false,
  className,
  children,
  type = "button",
  ...props
}: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-full border text-sm font-medium transition-colors duration-150 cursor-pointer shrink-0",
        selected
          ? "bg-forest-100 border-forest-700 text-forest-800"
          : "bg-ivory-100 border-ivory-300 text-brown-900 hover:border-gold-500 hover:bg-ivory-200/70",
        className
      )}
      {...props}
    >
      {selected && <Check className="w-3.5 h-3.5 stroke-[1.75]" aria-hidden="true" />}
      <span>{children}</span>
    </button>
  );
}
