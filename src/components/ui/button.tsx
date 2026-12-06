import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-semibold transition-colors duration-200 disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none",
  {
    variants: {
      variant: {
        primary:
          "bg-spice-600 text-ivory-100 hover:bg-spice-700 active:bg-spice-700 rounded-full px-6 h-12 max-sm:h-[52px]",
        secondary:
          "border-[1.5px] border-forest-700 text-forest-700 bg-transparent hover:bg-forest-700 hover:text-ivory-100 rounded-full px-6 h-12 max-sm:h-[52px]",
        secondaryLight:
          "border-[1.5px] border-ivory-100/85 text-ivory-100 bg-transparent hover:bg-ivory-100 hover:text-forest-800 rounded-full px-6 h-12 max-sm:h-[52px]",
        forest:
          "bg-forest-700 text-ivory-100 hover:bg-forest-800 rounded-full px-6 h-12 max-sm:h-[52px]",
        quiet:
          "quiet-link-underline text-current bg-transparent px-1 min-h-[44px] rounded-sm font-medium",
        ghost:
          "bg-transparent hover:bg-ivory-200/80 text-brown-900 rounded-full min-h-[44px] min-w-[44px]",
      },
      size: {
        default: "",
        sm: "h-11 px-4 text-xs",
        icon: "h-11 w-11 p-0 rounded-full",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
