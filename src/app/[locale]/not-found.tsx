import Link from "next/link";
import { PrakritiLogo } from "@/components/brand/PrakritiLogo";
import { Button } from "@/components/ui/button";

export default function LocaleNotFoundPage() {
  return (
    <div className="bg-ivory-100 py-16 sm:py-24">
      <div className="mx-auto max-w-lg px-4 text-center space-y-6">
        <div className="flex justify-center">
          <PrakritiLogo />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest-700">
            404 · Page Not Found
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-brown-900">
            This Pantry Shelf Is Empty
          </h1>
          <p className="text-sm sm:text-base text-brown-700 leading-relaxed">
            The page or product you are looking for may have moved or is no longer published.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button asChild variant="primary">
            <Link href="/en">Return Home</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/en/shop">Browse Catalogue</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
