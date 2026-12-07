"use client";

import * as React from "react";
import { X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

const SESSION_KEY = "pp_announcement_dismissed_v1";
const EVENT_NAME = "pp-announcement-change";

function subscribe(callback: () => void) {
  window.addEventListener(EVENT_NAME, callback);
  return () => window.removeEventListener(EVENT_NAME, callback);
}

function getSnapshot() {
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === "true";
  } catch {
    return false;
  }
}

export function AnnouncementBar({
  announcement,
}: {
  announcement?: { enabled: boolean; en: string; te: string } | null;
}) {
  const locale = useLocale() as "en" | "te";
  const t = useTranslations("announcement");
  const dismissed = React.useSyncExternalStore(
    subscribe,
    getSnapshot,
    () => false
  );

  if (dismissed || announcement?.enabled === false) return null;

  const text =
    locale === "te" && announcement?.te
      ? announcement.te
      : announcement?.en || t("text");

  const handleDismiss = () => {
    try {
      window.sessionStorage.setItem(SESSION_KEY, "true");
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event(EVENT_NAME));
  };

  return (
    <div className="dark-surface relative z-40 flex h-9 w-full items-center justify-center bg-forest-700 px-10 text-center text-[13px] text-ivory-100 border-b border-forest-800/40">
      <p className="truncate font-normal tracking-wide">{text}</p>
      <button
        type="button"
        onClick={handleDismiss}
        aria-label={t("dismiss")}
        className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full text-ivory-100/85 hover:bg-forest-800 hover:text-ivory-100 cursor-pointer"
      >
        <X className="h-3.5 w-3.5 stroke-[1.75]" />
      </button>
    </div>
  );
}
