"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LocaleErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="bg-ivory-100 py-16 sm:py-24">
      <div className="mx-auto max-w-lg px-4 text-center space-y-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-spice-600/35 bg-spice-600/10 text-spice-700">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest-700">
            Temporary Connection Issue
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-brown-900">
            Unable to Load This Page Right Now
          </h1>
          <p className="text-sm sm:text-base text-brown-700 leading-relaxed">
            A temporary database or network issue occurred. Your cart and saved items remain intact. Please retry cleanly.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button type="button" variant="primary" onClick={() => reset()}>
            <RotateCw className="h-4 w-4" />
            <span>Try Again</span>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/en">Go Home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
