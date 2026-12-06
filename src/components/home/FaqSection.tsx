"use client";

import * as React from "react";
import { useMessages, useTranslations } from "next-intl";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

interface FaqItem {
  q: string;
  a: string;
}

/**
 * Spec Section 3.10: Two-column FAQ accordion on desktop,
 * gold hairline separators and plus/minus glyphs.
 */
export function FaqSection() {
  const t = useTranslations("faq");
  const messages = useMessages() as { faq?: { items?: FaqItem[] } };
  const items = messages.faq?.items ?? [];

  const splitIndex = Math.ceil(items.length / 2);
  const leftColumn = items.slice(0, splitIndex);
  const rightColumn = items.slice(splitIndex);

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="paper-grain bg-ivory-100 py-16 sm:py-22 lg:py-28"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 xl:px-12">
        <div className="max-w-[60ch] space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-ink">
            {t("eyebrow")}
          </p>
          <h2
            id="faq-heading"
            className="font-display text-[30px] sm:text-[38px] lg:text-[44px] font-medium leading-tight text-brown-900"
          >
            {t("title")}
          </h2>
          <p className="text-base text-brown-700 leading-relaxed">
            {t("subtitle")}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-x-12 lg:grid-cols-2">
          <Accordion type="single" collapsible className="border-t border-gold-500/45">
            {leftColumn.map((item, idx) => (
              <AccordionItem key={`faq-l-${idx}`} value={`faq-l-${idx}`}>
                <AccordionTrigger>{item.q}</AccordionTrigger>
                <AccordionContent>{item.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>

          <Accordion type="single" collapsible className="border-t border-gold-500/45 lg:border-t">
            {rightColumn.map((item, idx) => (
              <AccordionItem key={`faq-r-${idx}`} value={`faq-r-${idx}`}>
                <AccordionTrigger>{item.q}</AccordionTrigger>
                <AccordionContent>{item.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
}
