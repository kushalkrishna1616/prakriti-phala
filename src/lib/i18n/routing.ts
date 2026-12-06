import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "te"],
  defaultLocale: "en",
  localeDetection: true,
});

export type AppLocale = (typeof routing.locales)[number];
