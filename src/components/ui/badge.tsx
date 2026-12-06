import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] leading-none",
  {
    variants: {
      variant: {
        placeholder:
          "border border-dashed border-gold-500 bg-ivory-100/95 text-gold-ink",
        placeholderDark:
          "border border-dashed border-gold-500/80 bg-forest-800/80 text-ivory-100",
        lowStock: "bg-spice-600 text-ivory-100",
        outOfStock: "bg-ivory-300 text-brown-900",
        forest: "bg-forest-100 text-forest-800 border border-forest-700/20",
      },
    },
    defaultVariants: {
      variant: "placeholder",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
