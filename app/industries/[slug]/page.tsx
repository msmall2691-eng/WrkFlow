import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pageMeta } from "@/lib/seo";
import { siteNav } from "@/lib/content";
import StageTopBar from "@/components/stage/StageTopBar";
import Footer from "@/components/Footer";
import CommandPalette from "@/components/CommandPalette";
import StackedHeading from "@/components/StackedHeading";
import {
  byIndustry,
  industriesPresent,
  industryLabels,
  industryPages,
  industryCopy,
  statusLabels,
  typeLabels,
  worksForAnyBusiness,
  type CatalogIndustry,
  type CatalogItem,
} from "@/lib/catalog";

/*
  /industries/[slug] — everything proven in one trade, plus the things that
  work for any business.

  Reads `byIndustry`, `worksForAnyBusiness` and `industriesPresent` from
  lib/catalog.ts, so tagging a row's `industries` is all it takes to put it
  on this page. Copy comes from `industryPages` / `industryCopy` in the
  same file rather than being written here, so the pitch has one author.

  **No prices**, by the rule the catalog already states: figures live on
  /pricing so nothing elsewhere can disagree with them. **No timelines**
  either, because no row carries one and a number nobody set is the same
  failure as a price nobody set.

  **Every picture is a real capture** — `item.image`, drawn only when the
  row has one, exactly as the catalog's own cards do.
*/

export function generateStaticParams() {
  return industriesPresent().map((slug) => ({ slug }));
}

/* Only the five trades that have a row. Anything else is a 404 rather
   than an empty page, which is the same posture as a `workbench` row
   having no detail page. */
export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

function industryFromSlug(slug: string): CatalogIndustry | undefined {
  return industriesPresent().find((i) => i === slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const industry = industryFromSlug(slug);
  if (!industry) return {};
  return pageMeta({
    title: `${industryLabels[industry]} websites, tools and systems`,
    description: industryCopy[industry].summary,
    path: `/industries/${industry}`,
  });
}

function IndustryItemCard({ item }: { item: CatalogItem }) {
  const type = typeLabels[item.type];
  const status = statusLabels[item.status];

  return (
    <Link
      href={`/catalog/${item.id}`}
      className="cp-tile !rounded-xl flex h-full flex-col overflow-hidden no-underline"
    >
      {item.image && (
        <span className="relative block aspect-[16/10] w-full overflow-hidden border-b border-[color:var(--cp-hairline)] bg-[color:var(--cp-well)]">
          <Image
            src={item.image}
            alt={`${item.name}, a real screen`}
            fill
            sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
            className={item.fit === "contain" ? "object-contain p-3" : "object-cover object-top"}
          />
        </span>
      )}

      <span className="flex flex-1 flex-col justify-between p-4">
        <span>
          <span className="flex flex-wrap items-center gap-2 text-[11.5px]">
            <span className="rounded-md border border-[color:var(--cp-hairline-strong)] px-2 py-0.5 font-medium text-[color:var(--cp-soft)]">
              {type.label}
            </span>
            <span className="text-[color:var(--cp-faint)]">{status.label}</span>
          </span>

          <span className="mt-2.5 block text-[16px] font-semibold leading-snug text-[color:var(--cp-ink)]">
            {item.name}
          </span>
          <span className="mt-1 block text-[13px] leading-relaxed text-[color:var(--cp-muted)]">
            {item.oneLineSpec}.
          </span>
        </span>

        <span className="mt-4 inline-flex items-center text-[13px] font-semibold text-[color:var(--cp-violet-ink)]">
          See details &amp; pairings <span aria-hidden="true">&nbsp;→</span>
        </span>
      </span>
    </Link>
  );
}

export default async function IndustryPage({ params }: Props) {
  const { slug } = await params;
  const industry = industryFromSlug(slug);
  if (!industry) notFound();

  const present = industriesPresent();
  const label = industryLabels[industry];
  const copy = industryCopy[industry];
  const tradeItems = byIndustry(industry);
  const universalItems = worksForAnyBusiness();

  return (
    <div className="cp cp-inner">
      {/* `here` is this page, not "Catalog": the bar names the current page
          beside the wordmark, and naming a different one is how a visitor
          loses track of where they are. */}
      <StageTopBar
        inFlow
        cta="book"
        nav={siteNav}
        here={label}
        bookHref="/?offer=call#contact"
      />

      <main>
        {/* 1 — switcher and hero. */}
        <section className="border-b border-[var(--cp-line)] pb-10 pt-8 md:pt-12">
          <div className="mx-auto max-w-6xl px-6">
            <nav aria-label="Industries" className="mb-6 flex flex-wrap items-center gap-2">
              <Link
                href="/catalog"
                className="inline-flex min-h-9 items-center rounded-full border border-[color:var(--cp-hairline-strong)] px-3 text-[12px] font-medium text-[color:var(--cp-soft)] no-underline hover:text-[color:var(--cp-ink)]"
              >
                ← {industryPages.allCatalog}
              </Link>
              {present.map((ind) => {
                const active = ind === industry;
                return (
                  <Link
                    key={ind}
                    href={`/industries/${ind}`}
                    aria-current={active ? "page" : undefined}
                    className={
                      active
                        ? "inline-flex min-h-9 items-center rounded-full bg-[color:var(--cp-ink)] px-3.5 text-[12px] font-semibold text-[color:var(--cp-on-ink)] no-underline"
                        : "inline-flex min-h-9 items-center rounded-full border border-[color:var(--cp-hairline-strong)] px-3.5 text-[12px] font-medium text-[color:var(--cp-soft)] no-underline hover:text-[color:var(--cp-ink)]"
                    }
                  >
                    {industryLabels[ind]}
                  </Link>
                );
              })}
            </nav>

            <StackedHeading as="h1" lead={copy.lead} trail={copy.trail} />
            <p className="mt-3 max-w-2xl text-[15.5px] leading-relaxed text-[color:var(--cp-muted)]">
              {copy.summary}
            </p>

            <ul className="m-0 mt-5 grid list-none gap-2.5 p-0 sm:grid-cols-3">
              {copy.painPoints.map((point) => (
                <li
                  key={point}
                  className="rounded-xl border border-[color:var(--cp-hairline)] bg-[color:var(--cp-fill)] px-3.5 py-2.5 text-[12.5px] leading-snug text-[color:var(--cp-soft)]"
                >
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 2 — proven in this trade. */}
        <section className="py-12">
          <div className="mx-auto max-w-6xl px-6">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <h2 className="m-0 text-xl font-semibold text-[color:var(--cp-ink)]">
                  {industryPages.proven.heading(label)}
                </h2>
                <p className="m-0 mt-1 text-[13.5px] text-[color:var(--cp-muted)]">
                  {industryPages.proven.body}
                </p>
              </div>
              {/* The handover to the grid that already exists, rather than
                  /builder, which has no route yet: a link that cannot be
                  followed reads as a screen that exists. */}
              <Link
                href={`/catalog?industry=${industry}`}
                className="inline-flex min-h-10 items-center text-[13px] font-semibold text-[color:var(--cp-violet-ink)] no-underline hover:opacity-80"
              >
                {industryPages.browse(label)} <span aria-hidden="true">&nbsp;→</span>
              </Link>
            </div>

            <ul className="m-0 mt-6 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
              {tradeItems.map((item) => (
                <li key={item.id}>
                  <IndustryItemCard item={item} />
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 3 — the rest of the catalog, named as what it is rather than
            folded in: a row that serves any business is not evidence of
            work in this trade, and merging the lists would read as that. */}
        <section className="border-t border-[var(--cp-line)] py-12">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="m-0 text-xl font-semibold text-[color:var(--cp-ink)]">
              {industryPages.anyBusiness.heading(label)}
            </h2>
            <p className="m-0 mt-1 text-[13.5px] text-[color:var(--cp-muted)]">
              {industryPages.anyBusiness.body}
            </p>

            <ul className="m-0 mt-6 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
              {universalItems.map((item) => (
                <li key={item.id}>
                  <IndustryItemCard item={item} />
                </li>
              ))}
            </ul>

            <p className="mt-8 max-w-2xl text-[12.5px] leading-relaxed text-[color:var(--cp-faint)]">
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
