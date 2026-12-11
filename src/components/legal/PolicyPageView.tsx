import { Link } from "@/lib/i18n/navigation";

export interface PolicySectionBlock {
  heading: string;
  body: string;
}

export function PolicyPageView({
  locale,
  breadcrumbLabel,
  eyebrow,
  title,
  customBody,
  factualSections,
  pendingApprovalNotice,
  extraContent,
}: {
  locale: "en" | "te";
  breadcrumbLabel: string;
  eyebrow: string;
  title: string;
  customBody: string | null;
  factualSections: PolicySectionBlock[];
  pendingApprovalNotice?: string | null;
  extraContent?: React.ReactNode;
}) {
  return (
    <div className="bg-ivory-100 py-10 sm:py-16">
      <div className="mx-auto max-w-[920px] px-4 sm:px-8">
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex items-center gap-2 text-xs text-brown-700"
        >
          <Link href="/" className="hover:text-spice-600 underline-offset-4 hover:underline">
            {locale === "te" ? "హోమ్" : "Home"}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-brown-900">{breadcrumbLabel}</span>
        </nav>

        <header className="border-b border-ivory-300 pb-6 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest-700">
            {eyebrow}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-brown-900">
            {title}
          </h1>
        </header>

        <div className="mt-8 space-y-6">
          {customBody ? (
            <section className="rounded-[14px] border border-ivory-300 bg-ivory-200/50 p-6 sm:p-8">
              <div className="whitespace-pre-line text-base leading-relaxed text-brown-900">
                {customBody}
              </div>
            </section>
          ) : null}

          {factualSections.map((sec) => (
            <section
              key={sec.heading}
              className="rounded-[14px] border border-ivory-300 bg-ivory-200/40 p-6 space-y-2"
            >
              <h2 className="font-display text-xl font-semibold text-brown-900">
                {sec.heading}
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-brown-700">
                {sec.body}
              </p>
            </section>
          ))}

          {extraContent}

          {!customBody && pendingApprovalNotice && (
            <aside className="rounded-[12px] border border-dashed border-gold-500/70 bg-ivory-200/60 p-4 text-xs sm:text-sm text-brown-700 leading-relaxed">
              {pendingApprovalNotice}
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
