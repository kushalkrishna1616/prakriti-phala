"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface PasswordInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  id: string;
}

export const PasswordInput = React.forwardRef<
  HTMLInputElement,
  PasswordInputProps
>(({ className, id, ...props }, ref) => {
  const t = useTranslations("auth");
  const [visible, setVisible] = React.useState(false);

  return (
    <div className="relative flex items-center">
      <Input
        ref={ref}
        id={id}
        type={visible ? "text" : "password"}
        className={cn("pr-12", className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? t("hidePassword") : t("showPassword")}
        aria-pressed={visible}
        className="absolute right-1 inline-flex h-11 w-11 items-center justify-center rounded-[8px] text-brown-700 hover:text-brown-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-ink cursor-pointer"
      >
        {visible ? (
          <EyeOff className="h-[18px] w-[18px] stroke-[1.5]" />
        ) : (
          <Eye className="h-[18px] w-[18px] stroke-[1.5]" />
        )}
      </button>
    </div>
  );
});
PasswordInput.displayName = "PasswordInput";
