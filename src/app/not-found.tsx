import Link from "next/link";

export default function RootNotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#F7F2E5] px-4 text-center text-[#241A12]">
      <div className="max-w-md space-y-5">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#345237]">
          404 · Prakriti Phala
        </p>
        <h1 className="text-3xl font-medium">Page Not Found</h1>
        <p className="text-sm text-[#5A4637]">
          The requested address does not exist. Visit our storefront to explore traditional Indian Podulu and Palukulu.
        </p>
        <div className="flex justify-center gap-3">
          <Link
            href="/en"
            className="inline-flex h-11 items-center rounded-full bg-[#345237] px-6 text-sm font-semibold text-[#F7F2E5]"
          >
            Open Storefront
          </Link>
        </div>
      </div>
    </main>
  );
}
