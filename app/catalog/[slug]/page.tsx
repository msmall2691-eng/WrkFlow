import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pageMeta } from "@/lib/seo";
import { siteNav } from "@/lib/content";
import StageTopBar from "@/components/stage/StageTopBar";
import Footer from "@/components/Footer";
import CommandPalette from "@/components/CommandPalette";
import {
  availability,
  catalogDetail,
  findBySlug,
  industryLabels,
  listedItems,
  pairedWith,
  typeLabels,
  type CatalogItem,
  type CatalogLink,
} from "@/lib/catalog";

/*
  /catalog/[slug] — one thing, in full.

  **Why the page exists.** /catalog is an index of thirty-one things, and
  an index can only afford a line each. Everything a row genuinely knows —
  what it connects to, where it is running, what completes it — was either
  crammed onto a card or not shown at all, and the card that tried was the
  reason the page measured nineteen screens at 390px. The index stays an
  index; this is where one thing gets room.

  **It carries no price, and that is load-bearing rather than incidental.**
  Meg: prices live on /pricing and nowhere else (Nov 30 2026). This is the
  page where a figure would feel most natural, so the only thing said about
  money is the pointer in `catalogDetail.price`. `item.price` is in the
  data, has one author in `marketItems` / `smallProjects`, and is simply
  not read here.

  **`findBySlug` is the gate, and it refuses two different things.** An
  unknown slug 404s, and so does a `workbench` row — a published page about
  an unbuilt idea is exactly the claim `status: "workbench"` exists to
  deny. `generateStaticParams` reads `listedItems`, so the set of pages and
  the set of things that exist are the same set by construction, and
  `dynamicParams = false` means a slug outside it is a 404 rather than a
  shell rendered on demand.

  **Every picture is a real capture**, per lib/catalog.ts, which is also
  why the image is rendered only when there is one rather than given a
  placeholder frame.
*/

export function generateStaticParams() {
  return listedItems.map((i) => ({ slug: i.id }));
}

/* Everything listed is known at build time, so anything else is a 404. */
export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = findBySlug(slug);
  if (!item) return {};
  return pageMeta({
    /* Bare title — the root layout appends " · M Studio". The type is in it
       because "Booking" alone says nothing about what is being offered. */
    title: `${item.name} · ${typeLabels[item.type].label}`,
    /* `oneLineSpec` is the 10-to-16-word description written for exactly
       this job and specified to carry no price, so a search result cannot
       show a figure the site has taken down. The OpenGraph title and
       description come off these two through `pageMeta`, which also
       attaches the site's generated share image. */
    description: `${item.oneLineSpec}. ${item.outcome}`,
    path: `/catalog/${item.id}`,
  });
}

export default async function CatalogItemPage({ params }: Props) {
  const { slug } = await params;
  const item = findBySlug(slug);
  if (!item) notFound();

  const paired = pairedWith(item.id);
  const type = typeLabels[item.type];
  /* The one link that opens the real thing, if the row has one. An
     internal `proof` points at a case study, which is evidence rather
     than a product, so it is deliberately not counted here. */
  const openable = item.primary ?? (item.proof?.external ? item.proof : undefined);

  return (
    <div className="cp cp-inner">
      <StageTopBar inFlow cta="book" nav={siteNav} here="Catalog" bookHref="/contact?offer=call" />

      <main>
        <section className="pb-12 pt-8 md:pt-12">
          <div className="mx-auto max-w-5xl px-6">
            <Link
              href="/catalog"
              className="inline-flex min-h-11 items-center text-[13px] font-semibold text-[color:var(--cp-violet-ink)] no-underline hover:opacity-80"
            >
              <span aria-hidden="true">←</span>&nbsp;{catalogDetail.back}
            </Link>

            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              {/* The type badge, from `typeLabels` rather than `typeBadge`:
                  the field is absent on workbench rows by design, and those
                  never reach this page, so the map is the one that always
                  has a word. */}
              <span className="inline-flex items-center rounded-md border border-[color:var(--cp-hairline-strong)] px-2 py-1 text-[11.5px] font-medium text-[color:var(--cp-soft)]">
                {type.label}
              </span>
              <span className="text-[12.5px] text-[color:var(--cp-faint)]">
                {availability[item.status]}
              </span>
            </div>

            <h1 className="m-0 mt-3 text-3xl font-semibold tracking-tight text-[color:var(--cp-ink)] md:text-4xl">
              {item.name}
            </h1>
            <p className="m-0 mt-3 max-w-2xl text-[16.5px] leading-relaxed text-[color:var(--cp-muted)]">
              {item.oneLineSpec}.
            </p>

            <p className="m-0 mt-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full border border-[color:var(--cp-violet-line)] px-3 py-1 text-[12px] font-medium text-[color:var(--cp-violet-ink)]">
                Best fit: {item.bestFitLabel}
              </span>
              {/*
                Industry chips only where the data has one. A row with no
                industries shows nothing here — never an "All industries"
                chip, which would read as a claim of universal fit where
                the truth is an absence of evidence (see `CatalogIndustry`).
              */}
              {/* And not an industry the best-fit tag beside it has
                  already named. "Best fit: Short-Term Rentals" next to a
                  chip reading "Short-Term Rentals" is the same fact
                  printed twice, which is what it looked like on screen. */}
              {item.industries
                .filter((i) => !item.bestFitLabel.includes(industryLabels[i]))
                .map((i) => (
                  <span
                    key={i}
                    className="inline-flex items-center rounded-full border border-[color:var(--cp-hairline-strong)] px-3 py-1 text-[12px] text-[color:var(--cp-soft)]"
                  >
                    {industryLabels[i]}
                  </span>
                ))}
            </p>

            {/*
              **`ctaLabel` goes on whichever button does what it says.**

              `openable` is the row's own definition of "something that
              opens and works today" — the demo on this site, or an
              external `proof` that is the running product — which is the
              exact rule the labels were classified under. Where there is
              one, it carries the row's words ("See Demo", "View Kit") and
              the ask beside it is neutral; where there is not, the words
              are already "Request Scope" and they go on the ask.
            */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              {openable ? (
                <>
                  <DetailLink
                    link={openable}
                    label={item.ctaLabel}
                    cls={BTN_SOLID}
                  />
                  <Link href={catalogDetail.askHref(item.id)} className={BTN_QUIET}>
                    {catalogDetail.ask}
                  </Link>
                </>
              ) : (
                <Link href={catalogDetail.askHref(item.id)} className={BTN_SOLID}>
                  {item.ctaLabel}
                </Link>
              )}
            </div>
          </div>
        </section>

        {item.image && (
          <section className="pb-12">
            <div className="mx-auto max-w-5xl px-6">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[color:var(--cp-hairline)] bg-[color:var(--cp-well)]">
                <Image
                  src={item.image}
                  alt={`${item.name}, a real screen`}
                  fill
                  sizes="(min-width: 1024px) 960px, 100vw"
                  priority
                  className={
                    item.fit === "contain" ? "object-contain p-4" : "object-cover object-top"
                  }
                />
              </div>
              <p className="m-0 mt-2 text-[12px] text-[color:var(--cp-faint)]">
                A real screen, captured from the running build.
              </p>
            </div>
          </section>
        )}

        <section className="pb-14">
          <div className="mx-auto grid max-w-5xl gap-10 px-6 md:grid-cols-3">
            <div className="md:col-span-2">
              {item.chips && (
                <Block heading={catalogDetail.includes}>
                  <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                    {item.chips.map((c) => (
                      <li key={c.href}>
                        <Link
                          href={c.href}
                          className="inline-flex min-h-11 items-center rounded-md border border-[color:var(--cp-hairline-strong)] px-3 text-[12.5px] text-[color:var(--cp-soft)] no-underline hover:text-[color:var(--cp-ink)]"
                        >
                          {c.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </Block>
              )}

              {/* `connects` names services a shipped build is actually wired
                  to, so this section is absent rather than empty where
                  nothing is. */}
              {item.connects && (
                <Block heading={catalogDetail.connects}>
                  <ul className="m-0 flex list-none flex-wrap gap-x-2 gap-y-1.5 p-0">
                    {item.connects.map((c) => (
                      <li
                        key={c}
                        className="rounded-md bg-[color:var(--cp-fill)] px-2.5 py-1 text-[12.5px] text-[color:var(--cp-soft)]"
                      >
                        {c}
                      </li>
                    ))}
                  </ul>
                </Block>
              )}

              {/* Not when it is already the button at the top of the page. */}
              {item.proof && item.proof !== openable && (
                <Block heading={catalogDetail.proof}>
                  {/* In the link's own existing words, so a case study is
                      never dressed up as a live demo. */}
                  <DetailLink
                    link={item.proof}
                    cls="inline-flex min-h-11 items-center text-[14px] font-semibold text-[color:var(--cp-violet-ink)] no-underline hover:opacity-80"
                  />
                </Block>
              )}
            </div>

            <aside>
              <div className="rounded-xl border border-[color:var(--cp-hairline-strong)] p-5">
                <h2 className="m-0 text-[13px] font-semibold uppercase tracking-wider text-[color:var(--cp-faint)]">
                  {catalogDetail.price.label}
                </h2>
                <p className="m-0 mt-2 text-[13.5px] leading-relaxed text-[color:var(--cp-muted)]">
                  {catalogDetail.price.body}
                </p>
                <Link
                  href={catalogDetail.price.href}
                  className="mt-3 inline-flex min-h-11 items-center text-[13.5px] font-semibold text-[color:var(--cp-violet-ink)] no-underline hover:opacity-80"
                >
                  {catalogDetail.price.cta} <span aria-hidden="true">&nbsp;→</span>
                </Link>
              </div>
            </aside>
          </div>
        </section>

        {paired.length > 0 && (
          <section className="border-t border-[color:var(--cp-line)] py-12">
            <div className="mx-auto max-w-5xl px-6">
              <h2 className="m-0 text-xl font-semibold text-[color:var(--cp-ink)]">
                {catalogDetail.paired.heading}
              </h2>
              <p className="m-0 mt-1.5 text-[14px] text-[color:var(--cp-muted)]">
                {catalogDetail.paired.note}
              </p>
              <ul className="m-0 mt-5 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
                {paired.map((p) => (
                  <li key={p.id}>
                    <PairedCard item={p} />
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </main>
      <Footer />
      <CommandPalette />
    </div>
  );
}

const BTN_SOLID =
  "inline-flex min-h-11 items-center rounded-lg bg-[color:var(--cp-ink)] px-5 text-[14px] font-semibold text-[color:var(--cp-on-ink)] no-underline hover:opacity-90";
const BTN_QUIET =
  "inline-flex min-h-11 items-center rounded-lg border border-[color:var(--cp-hairline-strong)] px-5 text-[14px] font-semibold text-[color:var(--cp-ink)] no-underline hover:opacity-80";

function Block({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <div className="mt-8 first:mt-0">
      <h2 className="m-0 text-[13px] font-semibold uppercase tracking-wider text-[color:var(--cp-faint)]">
        {heading}
      </h2>
      <div className="mt-2.5">{children}</div>
    </div>
  );
}

function DetailLink({
  link,
  label,
  cls,
}: {
  link: CatalogLink;
  label?: string;
  cls: string;
}) {
  const text = label ?? link.label;
  return link.external ? (
    <a href={link.href} target="_blank" rel="noopener noreferrer" className={cls}>
      {text} <span aria-hidden="true">&nbsp;↗</span>
    </a>
  ) : (
    <Link href={link.href} className={cls}>
      {text}
    </Link>
  );
}

/*
  A pairing, drawn the way a card is drawn on the index and linking to the
  same place: the detail page of the other thing. One shape for "a thing in
  the catalog" wherever it appears, so a visitor never has to learn a
  second one.
*/
function PairedCard({ item }: { item: CatalogItem }) {
  return (
    <Link
      href={`/catalog/${item.id}`}
      className="cp-tile !rounded-xl flex min-h-11 flex-col items-start px-4 py-3.5 no-underline"
    >
      <span className="text-[11.5px] font-medium text-[color:var(--cp-faint)]">
        {typeLabels[item.type].label}
      </span>
      <span className="mt-1 text-[15px] font-semibold leading-snug text-[color:var(--cp-ink)]">
        {item.name}
      </span>
      <span className="mt-1 text-[12.5px] leading-snug text-[color:var(--cp-muted)]">
        {item.oneLineSpec}.
      </span>
    </Link>
  );
}
