"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { PrakritiLogo } from "@/components/brand/PrakritiLogo";

interface AuthFormCardProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function AuthFormCard({
  title,
  subtitle,
  children,
  footer,
}: AuthFormCardProps) {
  const t = useTranslations("auth");

  return (
    <section className="bg-ivory-100 py-10 sm:py-16">
      <div className="mx-auto max-w-[520px] px-4 sm:px-6">
        <div className="overflow-hidden rounded-[18px] border border-ivory-300 bg-ivory-100 shadow-lift">
          <div className="bg-forest-800 px-6 py-7 sm:px-8 text-ivory-100">
            <div className="mb-4">
              <PrakritiLogo tone="ivoryOnForest" compact />
            </div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-500">
              {t("brandEyebrow")}
            </p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-medium text-ivory-100">
              {title}
            </h1>
            <p className="mt-2 text-sm text-ivory-200/85 leading-relaxed">
              {subtitle}
            </p>
          </div>

          <div className="px-6 py-7 sm:px-8 space-y-6">{children}</div>

          {footer && (
            <div className="border-t border-ivory-300 bg-ivory-200/50 px-6 py-4 sm:px-8 text-sm text-brown-700">
              {footer}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
