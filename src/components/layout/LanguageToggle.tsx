"use client";

import * as React from "react";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";

export function LanguageToggle({
  dark = false,
  className,
}: {
  dark?: boolean;
  className?: string;
}) {
  const locale = useLocale() as "en" | "te";
  const pathname = usePathname();
  const router = useRouter();

  const switchTo = (nextLocale: "en" | "te") => {
    if (nextLocale === locale) return;
    router.replace(pathname, { locale: nextLocale, scroll: false });
  };

  return (
    <div
      role="group"
      aria-label="Language toggle"
      className={cn(
        "inline-flex items-center rounded-full border p-0.5 min-h-[44px]",
        dark
          ? "border-ivory-100/35 bg-forest-800 text-ivory-100"
          : "border-ivory-300 bg-ivory-200/80 text-brown-900",
        className
      )}
    >
      <button
        type="button"
        onClick={() => switchTo("en")}
        aria-pressed={locale === "en"}
        className={cn(
          "px-3 min-h-[38px] rounded-full text-xs font-semibold tracking-wider transition-colors cursor-pointer",
          locale === "en"
            ? dark
              ? "bg-ivory-100 text-forest-800"
              : "bg-forest-700 text-ivory-100"
            : "hover:opacity-80"
        )}
      >
        EN
      </button>
      <button
        type="button"
        lang="te"
        onClick={() => switchTo("te")}
        aria-pressed={locale === "te"}
        className={cn(
          "px-3 min-h-[38px] rounded-full text-xs font-semibold transition-colors cursor-pointer",
          locale === "te"
            ? dark
              ? "bg-ivory-100 text-forest-800"
              : "bg-forest-700 text-ivory-100"
            : "hover:opacity-80"
        )}
      >
        తె
      </button>
    </div>
  );
}
