"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Send, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import { cn } from "@/lib/utils";

interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
}

/**
 * Spec Section 3.13 & 12.4: Floating chatbot interface (Phase 1 UI preview).
 * - 56px circular forest button, ivory leaf-bubble glyph, bottom-right above mobile tab bar
 * - "Ask · అడగండి" pill appears for 4s on first visit only
 * - 380x560 panel on desktop, full-height sheet on mobile
 */
export function ChatWidget() {
  const locale = useLocale() as "en" | "te";
  const t = useTranslations("chat");
  const { reduceMotion } = useStorePreview();

  const [open, setOpen] = React.useState(false);
  const [showHintPill, setShowHintPill] = React.useState(false);
  const [panelLangOverride, setPanelLangOverride] = React.useState<"en" | "te" | null>(null);
  const panelLang = panelLangOverride ?? locale;
  const [inputValue, setInputValue] = React.useState("");
  const [messages, setMessages] = React.useState<ChatMessage[]>([
    { id: "welcome", role: "assistant", text: t("welcome") },
  ]);

  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    try {
      const seen = window.sessionStorage.getItem("pp_chat_hint_seen_v1");
      if (!seen) {
        window.sessionStorage.setItem("pp_chat_hint_seen_v1", "true");
        const showTimer = window.setTimeout(() => setShowHintPill(true), 120);
        const hideTimer = window.setTimeout(() => setShowHintPill(false), 4120);
        return () => {
          window.clearTimeout(showTimer);
          window.clearTimeout(hideTimer);
        };
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    const previewReply: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      role: "assistant",
      text: t("previewReply", { query: trimmed }),
    };

    setMessages((prev) => [...prev, userMsg, previewReply]);
    setInputValue("");
  };

  return (
    <>
      {/* Floating launcher button: 56px circular, bottom-right above mobile tab bar */}
      <div className="fixed bottom-20 right-4 z-40 flex items-center gap-2.5 sm:bottom-6 sm:right-6">
        <AnimatePresence>
          {showHintPill && !open && (
            <motion.div
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 8 }}
              transition={{ duration: 0.2 }}
              className="rounded-full border border-ivory-300 bg-ivory-100 px-3.5 py-2 text-xs font-semibold text-brown-900 shadow-lift"
            >
              <span>{t("pillPrefix")}</span>
              <span className="mx-1.5 text-gold-ink">·</span>
              <span lang="te" className="te-run">
                {t("pillTelugu")}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          ref={triggerRef}
          type="button"
          onClick={() => {
            setShowHintPill(false);
            setOpen((prev) => !prev);
          }}
          aria-expanded={open}
          aria-label={t("buttonLabel")}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-forest-700 text-ivory-100 shadow-lift border border-gold-500/40 hover:bg-forest-800 transition-colors cursor-pointer"
        >
          {/* Ivory leaf-bubble glyph */}
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M4 11.5C4 7.36 7.58 4 12 4C16.42 4 20 7.36 20 11.5C20 15.64 16.42 19 12 19C10.55 19 9.18 18.64 8 18L4.5 19.5L5.4 16.1C4.5 14.8 4 13.22 4 11.5Z"
              stroke="#F7F2E5"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M12 7.5C9.8 9 9.2 12 12 14.2C14.8 12 14.2 9 12 7.5Z"
              stroke="#B88A44"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      {/* Chat Panel: 380x560 desktop, full-height sheet on mobile */}
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={t("panelTitle")}
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className={cn(
              "fixed z-50 flex flex-col bg-ivory-100 text-brown-900 border border-ivory-300 shadow-lift overflow-hidden",
              "inset-0 sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[560px] sm:w-[380px] sm:rounded-[14px]"
            )}
          >
            {/* Header */}
            <div className="dark-surface flex items-center justify-between gap-2 bg-forest-700 px-4 py-3.5 text-ivory-100">
              <div className="min-w-0">
                <p className="font-display text-base font-semibold leading-tight truncate">
                  {t("panelTitle")}
                </p>
                <div className="mt-1">
                  <Badge variant="placeholderDark">{t("aiBadge")}</Badge>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <div className="inline-flex rounded-full border border-ivory-100/30 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setPanelLangOverride("en")}
                    className={cn(
                      "rounded-full px-2.5 py-1 font-semibold cursor-pointer",
                      panelLang === "en"
                        ? "bg-ivory-100 text-forest-800"
                        : "text-ivory-100/80"
                    )}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    lang="te"
                    onClick={() => setPanelLangOverride("te")}
                    className={cn(
                      "rounded-full px-2.5 py-1 font-semibold cursor-pointer",
                      panelLang === "te"
                        ? "bg-ivory-100 text-forest-800"
                        : "text-ivory-100/80"
                    )}
                  >
                    తె
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  aria-label={t("close")}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ivory-100 hover:bg-forest-800 cursor-pointer"
                >
                  <X className="h-5 w-5 stroke-[1.5]" />
                </button>
              </div>
            </div>

            {/* Phase 1 Honesty Notice */}
            <div className="border-b border-ivory-300 bg-ivory-200/80 px-4 py-2.5 text-xs text-brown-700 leading-relaxed">
              {t("previewNotice")}
            </div>

            {/* Messages Log */}
            <div
              role="log"
              aria-live="polite"
              className="flex-1 overflow-y-auto px-4 py-4 space-y-3"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "max-w-[85%] rounded-[14px] px-3.5 py-2.5 text-sm leading-relaxed",
                    msg.role === "assistant"
                      ? "bg-ivory-200 text-brown-900 border border-ivory-300"
                      : "ml-auto bg-forest-700 text-ivory-100"
                  )}
                >
                  {msg.text}
                </div>
              ))}
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="border-t border-ivory-300 bg-ivory-100 p-3 space-y-2"
            >
              <div className="flex items-center gap-2">
                <Input
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder={t("inputPlaceholder")}
                  aria-label={t("inputPlaceholder")}
                  className="h-11"
                />
                <button
                  type="submit"
                  aria-label={t("send")}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-spice-600 text-ivory-100 hover:bg-spice-700 cursor-pointer"
                >
                  <Send className="h-4 w-4 stroke-[1.75]" />
                </button>
              </div>
              <p className="text-[11px] text-brown-700 leading-snug">
                {t("disclaimer")}
              </p>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
