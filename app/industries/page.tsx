import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import StageTopBar from "@/components/stage/StageTopBar";
import Footer from "@/components/Footer";
import CommandPalette from "@/components/CommandPalette";
import StackedHeading from "@/components/StackedHeading";
import {
  industriesPresent,
  industryLabels,
  countInIndustry,
  industryPages,
} from "@/lib/catalog";
import { siteNav } from "@/lib/content";

/*
  /industries — the five trades, each a door into the catalog's own filter.

  Driven by `industriesPresent()`, which returns only trades that have at
  least one row, so a trade cannot appear here as an empty promise and a
  sixth one ships with its own page the moment a row carries it. The counts
  are `countInIndustry`, computed, never written down: a count is a claim
  about evidence.
*/
export const metadata: Metadata = pageMeta({
  title: "Industries",
  description:
    "Websites, apps and tools by trade: cleaning, short-term rentals, home services, childcare and professional services.",
  path: "/industries",
});

export default function IndustriesPage() {
  const present = industriesPresent();

  return (
    <div className="cp cp-inner">
      <StageTopBar
        inFlow
        cta="book"
        nav={siteNav}
        here="Industries"
        bookHref="/?offer=call#contact"
      />

      <main>
        <section className="border-b border-[var(--cp-line)] pb-9 pt-8 md:pb-11 md:pt-12">
          <div className="mx-auto max-w-6xl px-6">
            <p className="m-0 text-[13px] font-medium text-[color:var(--cp-faint)]">
              Industries · by trade
            </p>
            <StackedHeading
              as="h1"
              lead={industryPages.index.title.lead}
              trail={industryPages.index.title.trail}
            />
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[color:var(--cp-muted)]">
              {industryPages.index.intro}
            </p>
          </div>
        </section>

        <section className="py-9 md:py-12">
          <div className="mx-auto max-w-6xl px-6">
            <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
              {present.map((id) => {
                const label = industryLabels[id];
                const n = countInIndustry(id);
                return (
                  <li key={id} className="m-0">
                    <Link
                      href={`/industries/${id}`}
                      className="flex h-full flex-col rounded-xl border border-[color:var(--cp-hairline)] bg-[color:var(--cp-fill)] p-5 no-underline transition-colors hover:border-[color:var(--cp-hairline-strong)]"
                    >
                      <span className="block text-[15px] font-semibold leading-snug text-[color:var(--cp-ink)]">
                        {label}
                      </span>
                      <span className="mt-1.5 block text-[13px] leading-relaxed text-[color:var(--cp-muted)]">
                        {n === 1 ? "1 thing built for it" : `${n} things built for it`}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <p className="mt-6 max-w-2xl text-[12.5px] leading-relaxed text-[color:var(--cp-faint)]">
              {industryPages.note}
            </p>
          </div>
        </section>
      </main>

      <Footer />
      <CommandPalette />
    </div>
  );
}
