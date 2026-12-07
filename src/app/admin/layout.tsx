import type { Metadata } from "next";
import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import {
  DM_Sans,
  Fraunces,
  Noto_Sans_Telugu,
  Noto_Serif_Telugu,
} from "next/font/google";

export const dynamic = "force-dynamic";

const fraunces = Fraunces({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-fraunces",
  axes: ["SOFT", "opsz"],
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
  variable: "--font-dm-sans",
});

const notoSerifTelugu = Noto_Serif_Telugu({
  subsets: ["telugu"],
  weight: ["500", "600", "700"],
  display: "swap",
  variable: "--font-noto-serif-telugu",
});

const notoSansTelugu = Noto_Sans_Telugu({
  subsets: ["telugu"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-noto-sans-telugu",
});

export const metadata: Metadata = {
  title: "Admin Portal — Prakriti Phala",
  robots: { index: false, follow: false },
};

export default async function AdminRootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const messages = await getMessages({ locale: "en" });

  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${dmSans.variable} ${notoSerifTelugu.variable} ${notoSansTelugu.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-ivory-100 text-brown-900 font-sans">
        <NextIntlClientProvider locale="en" messages={messages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
