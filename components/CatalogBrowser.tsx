"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { track } from "@vercel/analytics";
import {
  catalog,
  catalogBrowse,
  catalogPage,
  categories,
  availability,
  countIn,
  getAction,
  industriesPresent,
  industryLabels,
  legacyShelf,
  listedItems,
  typeLabels,
  typesPresent,
  worksForAnyBusiness,
  type CatalogCategory,
  type CatalogIndustry,
  type CatalogItem,
  type CatalogLink,
  type CatalogType,
} from "@/lib/catalog";
import { requestOffer } from "@/lib/offer";

/*
  The browsable half of /catalog: the map of doors, and what is behind
  them.

  ───────────────────────────────────────────────────────────────────────
  **Nov 28 2026. Two densities and one control**, which is the whole of
  this change and both halves of it are answers to the same complaint.

  Measured before it, at 1440×900: 7.6 screens, eleven sections, 34 full
  screenshots, one section 5,507px tall — and at 390px, where Meg
  actually looks at this, **19 screens**. Twenty-eight things, each drawn
  at the same size as every other thing, is not a catalog; it is the
  inventory printed out. Her words for this area of the site were "its so
  confusting".

  *One: the default view is a list, not a gallery.* Under "All", each
  category is a short list of rows — a real thumbnail, the name, the
  price, one line of what it does. A visitor sweeps twenty-eight things in
  about three screens instead of nineteen. Pick a category and the same
  items are drawn as cards at full size, because by then the question has
  changed from "what is here" to "show me". Progressive disclosure, with
  the fold between the two put exactly where the visitor's own question
  turns.

  *Two: there is one control, and it is the map.* There used to be a row
  of eight tabs, and the page's hierarchy lived in the sections below
  them. The tabs are now seven tiles with the category's own blurb and its
  counted size, at the top of the page, which is the one place a visitor
  is still asking which door is theirs. A sticky strip takes over once
  you are down among the items, carrying where you are and a way back out
  rather than a second copy of the same eight words: two controls saying
  the same thing is how a page starts reading as a maze.

  **Counts are counted.** `countIn` reads `catalog`; nothing here writes a
  number into a sentence. That is CLAUDE.md's first rule applied to the
  thing on this page most tempting to type by hand, and it is the same
  reason `ServiceRouter`'s project count is computed.
  ───────────────────────────────────────────────────────────────────────

  The URL stays the source of truth (?c=websites), so a tile, the back
  button or a shared link all land on the same view. Legacy ?for= links
  from the homepage and earlier posts map onto a category. The page wraps
  this in <Suspense> with a plain list as the fallback, so no-JS visitors
  and search engines still get every item.

  Visual rules, on Meg's "less colours, more clean": neutral surfaces, ink
  for the one strong action, the single accent for text links and for the
  counted number, which is the same mono-and-accent the homepage gives its
  service index. Every card and every row carries a real screen (see
  lib/catalog.ts); workbench ideas are a text list with no picture.

  **Nov 28 2026, same day, second pass: no prices, and one action.** Meg
  asked for pricing off the site until the shape of it is settled, and for
  this page to be "clean, concise, simple". Nothing on this page reads
  `item.price` any more — see `getAction` in lib/catalog.ts for why that is
  a display decision rather than a deletion, and for why each thing now
  carries one obtain action plus its own proof link instead of three links
  that all looked equally important.

  Nothing here animates. The hover and press states are the ones `.cp-tile`
  and the existing links already carry, so there is no new motion to give a
  `prefers-reduced-motion` fallback to.
*/

const ids = categories.map((c) => c.id);
function isCategory(v: string | null): v is CatalogCategory {
  return !!v && (ids as string[]).includes(v);
}

/*
  ───────────────────────────────────────────────────────────────────────
  **Nov 30 2026: two filters, and they refine rather than re-navigate.**

  The map above answers "what do I need". It could not answer the two
  questions a visitor asks next — *what kind of thing is this* (a quoted
  build, something hosted that drops into a site I already have, something
  free I can open now) and *has this been done for a business like mine* —
  and both were in the data already, unread: `type` on every row and
  `industries` on eighteen of them.

  **Why they are not three doors in the same row as the seven.** That was
  the first shape and it is the documented failure of this page: two
  controls saying overlapping things is what read as a maze. So the map
  navigates and these refine. With neither filter set the page is exactly
  what it was. Set either one and the category grouping gives way to one
  flat grid of what matches, because at that point the visitor has
  stopped browsing shelves and started narrowing a list, and a grid
  broken into seven headed sections with one card in some of them is the
  same inventory printout this page was rebuilt away from.

  **The URL is the state**, `?type=` and `?industry=`, for the reason
  `?c=` already is: a filtered view is shareable, the back button works,
  and a direct visit to a filtered link renders filtered rather than
  rendering everything and then jumping. `typesPresent()` and
  `industriesPresent()` decide which buttons exist, so no control offers
  a door onto nothing.

  **An unfiltered industry is "Any industry", not "All industries".** The
  first is the absence of a filter; the second reads as a claim that
  every item serves every trade, which is the opposite of what thirteen
  empty `industries` arrays mean. Same reasoning as the missing chip on a
  card, and it is why `worksForAnyBusiness()` is rendered as its own
  labelled group under a filtered list instead of being hidden by it.
  ───────────────────────────────────────────────────────────────────────
*/
function isType(v: string | null): v is CatalogType {
  return !!v && (typesPresent() as string[]).includes(v);
}
function isIndustry(v: string | null): v is CatalogIndustry {
  return !!v && (industriesPresent() as string[]).includes(v);
}

export default function CatalogBrowser() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const raw = params.get("c");
  const legacy = params.get("for");
  const active: CatalogCategory | "all" = isCategory(raw)
    ? raw
    : legacy && legacyShelf[legacy]
      ? legacyShelf[legacy]
      : "all";

  const rawType = params.get("type");
  const rawIndustry = params.get("industry");
  const type: CatalogType | "all" = isType(rawType) ? rawType : "all";
  const industry: CatalogIndustry | "all" = isIndustry(rawIndustry) ? rawIndustry : "all";
  const filtering = type !== "all" || industry !== "all";

  /* One writer for the query string, so the three controls cannot each
     keep their own idea of what the URL means. `replace` rather than
     `push` for the category map's own reason: a filter press is a change
     of view, not a place in history to walk back through one tap at a
     time — but the parameters are real, so the back button still steps
     out of a filtered view to wherever the visitor came from. */
  function write(patch: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    next.delete("for");
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) next.delete(k);
      else next.set(k, v);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  /* Setting a filter clears the open shelf. The two are different
     questions and answering both at once leaves a visitor reading "Apps &
     portals" above a grid that is neither all of that shelf nor all of
     that filter, with no control on screen saying which. */
  function goType(t: CatalogType | "all") {
    write({ type: t === "all" ? null : t, c: null });
  }
  function goIndustry(i: CatalogIndustry | "all") {
    write({ industry: i === "all" ? null : i, c: null });
  }
  function go(c: CatalogCategory | "all") {
    write({ c: c === "all" ? null : c, type: null, industry: null });
  }

  const ready = catalog.filter((i) => i.status !== "workbench");
  /* Workbench ideas answer the filters too. A visitor who asked for
     plug-ins for rentals and got a list of every unbuilt idea underneath
     has been handed the one thing on this page that is not a product, as
     though it were the rest of the answer. */
  const coming = catalog.filter(
    (i) =>
      i.status === "workbench" &&
      (type === "all" || i.type === type) &&
      (industry === "all" || i.industries.includes(industry)) &&
      (filtering || active === "all" || i.categories.includes(active)),
  );
  const open = filtering ? null : active === "all" ? null : categories.find((c) => c.id === active)!;

  /* The filtered set, and the untagged rows kept beside it rather than
     under it. `byIndustry`/`worksForAnyBusiness` are not used directly
     because both halves also have to honour the type filter. */
  const matchesType = (i: CatalogItem) => type === "all" || i.type === type;
  const matched = listedItems.filter(
    (i) => matchesType(i) && (industry === "all" || i.industries.includes(industry)),
  );
  const anyBusiness =
    industry === "all" ? [] : worksForAnyBusiness().filter(matchesType);

  return (
    <div>
      {/*
        The map. A nav rather than a section, because seven labelled doors
        with their own sizes on them need no heading above to say what they
        are; the label is the question they answer.
      */}
      {/*
        **The map is hidden while a filter is on, and that is a fix from
        looking at the page rather than from reading the markup.** Visited
        directly, `/catalog?type=plugin&industry=short-term-rentals`
        rendered correctly filtered — and the first two screens at 1440
        were the title, the live strip and seven shelf doors, so what a
        visitor saw when they opened a shared filtered link was the
        unfiltered page. The DOM said it worked; the screen did not.

        Hiding it also says which axis is live. The two controls answer
        different questions, and a map of seven doors sitting above a
        grid that is neither one shelf nor all of them is the two-controls
        -one-job noise this page was rebuilt to get rid of. `Show
        everything` brings it back.
      */}
      {!filtering && (
      <nav aria-label={catalogPage.browse.label} className="scroll-mt-24" id="browse">
        <p className="m-0 text-[13px] font-semibold uppercase tracking-wider text-[color:var(--cp-faint)]">
          {catalogPage.browse.label}
        </p>
        <ul className="m-0 mt-3.5 grid list-none grid-cols-1 gap-2.5 p-0 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {categories.map((c) => {
            const on = active === c.id;
            const n = countIn(c.id);
            return (
              <li key={c.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => go(on ? "all" : c.id)}
                  className={`cp-tile !rounded-xl flex w-full cursor-pointer flex-col items-start px-4 py-3.5 text-left ${
                    on ? "!border-[color:var(--cp-violet-line)]" : ""
                  }`}
                >
                  <span className="flex w-full items-baseline gap-2.5">
                    <span className="min-w-0 flex-1 text-[15px] font-semibold leading-snug text-[color:var(--cp-ink)]">
                      {c.label}
                    </span>
                    <span className="shrink-0 font-mono text-[12px] tracking-wider text-[color:var(--cp-violet-ink)]">
                      {n}
                    </span>
                  </span>
                  <span className="mt-1 text-[12.5px] leading-snug text-[color:var(--cp-muted)]">
                    {c.blurb}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
      )}

      {/*
        The two filters. Buttons with `aria-pressed`, not divs: these are
        controls, and a screen reader has to be able to hear which one is
        on. 44px minimum tap target, because a phone is where most of these
        visitors arrive.
      */}
      <div
        className={`flex flex-col gap-3 ${
          filtering ? "" : "mt-9 border-t border-[color:var(--cp-hairline)] pt-6"
        }`}
      >
        <FilterRow
          label={catalogBrowse.type.label}
          allLabel={catalogBrowse.type.all}
          active={type}
          options={typesPresent().map((t) => ({ id: t, label: typeLabels[t].plural }))}
          onPick={goType}
        />
        <FilterRow
          label={catalogBrowse.industry.label}
          allLabel={catalogBrowse.industry.all}
          active={industry}
          options={industriesPresent().map((i) => ({ id: i, label: industryLabels[i] }))}
          onPick={goIndustry}
        />
      </div>

      {/*
        The sticky strip, and it deliberately does not repeat the map.
        Under "All" there is nothing to say and nothing sticks; once a door
        is open it carries which one, how many are behind it, and the way
        back out.
      */}
      {open && (
        /*
          Opaque, from the scope's own ground token rather than the
          translucent `.cp-sticky-bar`: card captures are light, and at 90%
          over a 16:10 screenshot the bar's own words were competing with
          the picture sliding under them. Looked at, not measured — the
          blur and the alpha both reported working.
        */
        <div className="sticky top-0 z-20 -mx-6 mt-10 flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-[color:var(--cp-line)] bg-[color:var(--ink)] px-6 py-3">
          {/*
            This *is* the open shelf's heading, not a label repeating one.
            Written as two, the bar and the section title both said "Apps &
            portals" within 60px of each other at the top of the view, which
            is the same two-controls-one-job noise the eight tabs were.
          */}
          <h2
            id={`sec-${open.id}`}
            className="m-0 min-w-0 flex-1 text-[15px] font-semibold tracking-tight text-[color:var(--cp-ink)]"
          >
            {/* The second tally, found by the no-counts test rather
                than by reading: this one said "28 things" over the
                open section while the other said it over the filtered
                heading. Both came off together. */}
            {open.label}
          </h2>
          <button
            type="button"
            onClick={() => go("all")}
            className="min-h-11 shrink-0 cursor-pointer border-0 bg-transparent p-0 text-[13.5px] font-semibold text-[color:var(--cp-violet-ink)] hover:opacity-80"
          >
            <span aria-hidden="true">←</span> {catalogPage.browse.everything}
          </button>
        </div>
      )}

      {filtering ? (
        <FilteredView
          matched={matched}
          anyBusiness={anyBusiness}
          type={type}
          industry={industry}
          onClear={() => write({ type: null, industry: null })}
        />
      ) : open ? (
        <CardSection
          id={open.id}
          blurb={open.blurb}
          items={ready.filter((i) => i.categories.includes(open.id))}
        />
      ) : (
        categories.map((c) => {
          const items = ready.filter((i) => i.categories[0] === c.id);
          if (!items.length) return null;
          return (
            <ListSection
              key={c.id}
              id={c.id}
              label={c.label}
              blurb={c.blurb}
              items={items}
              total={countIn(c.id)}
              onSeeAll={() => go(c.id)}
            />
          );
        })
      )}

      {coming.length > 0 && (
        <section
          aria-labelledby="coming-heading"
          className="mt-14 border-t border-[color:var(--cp-line)] pt-10"
        >
          <h2 id="coming-heading" className="m-0 text-lg font-semibold text-[color:var(--cp-ink)]">
            {catalogPage.coming.heading}
          </h2>
          <p className="mt-1 text-[14px] text-[color:var(--cp-muted)]">{catalogPage.coming.body}</p>
          <ul className="m-0 mt-5 list-none divide-y divide-[color:var(--cp-hairline)] rounded-xl border border-[color:var(--cp-hairline-strong)] p-0">
            {coming.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="m-0 text-[14.5px] font-semibold text-[color:var(--cp-ink)]">
                    {i.name}
                  </p>
                  <p className="m-0 mt-0.5 text-[13px] text-[color:var(--cp-muted)]">{i.outcome}</p>
                </div>
                <AskLink item={i} label={catalogPage.coming.cta} cls={QUIET} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/* ── the filters ────────────────────────────────────────────────────── */

/*
  One row of a filter, used for both of them so the primary and the
  secondary cannot drift into two interaction models. "All" is the first
  option rather than a separate clear button, because the absence of a
  filter is one of the choices and reads better as one.

  Real `<button>`s with `aria-pressed`, a visible `:focus-visible` ring
  from the scope's own token, and `min-h-11` for the 44px target.
*/
function FilterRow<T extends string>({
  label,
  allLabel,
  active,
  options,
  onPick,
}: {
  label: string;
  allLabel: string;
  active: T | "all";
  options: { id: T; label: string }[];
  onPick: (v: T | "all") => void;
}) {
  const chip = (on: boolean) =>
    `inline-flex min-h-11 cursor-pointer items-center rounded-lg border px-3.5 text-[13px] font-medium transition-opacity hover:opacity-80 ${
      on
        ? "border-[color:var(--cp-violet-line)] bg-[color:var(--cp-fill-strong)] text-[color:var(--cp-ink)]"
        : "border-[color:var(--cp-hairline-strong)] bg-transparent text-[color:var(--cp-soft)]"
    }`;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      {/* A group label, not a heading: this is a control, and the pressed
          state is what says where the visitor is. */}
      <span
        id={`filt-${label.replace(/\s+/g, "-").toLowerCase()}`}
        className="w-full text-[12px] font-semibold uppercase tracking-wider text-[color:var(--cp-faint)] sm:w-auto"
      >
        {label}
      </span>
      <div
        role="group"
        aria-labelledby={`filt-${label.replace(/\s+/g, "-").toLowerCase()}`}
        className="flex flex-wrap gap-2"
      >
        <button type="button" aria-pressed={active === "all"} onClick={() => onPick("all")} className={chip(active === "all")}>
          {allLabel}
        </button>
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={active === o.id}
            onClick={() => onPick(active === o.id ? "all" : o.id)}
            className={chip(active === o.id)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/*
  What a filtered view looks like: one flat grid, the untagged rows in
  their own labelled group beneath it, and a refusal that says which two
  things matched nothing rather than showing an empty page.
*/
function FilteredView({
  matched,
  anyBusiness,
  type,
  industry,
  onClear,
}: {
  matched: CatalogItem[];
  anyBusiness: CatalogItem[];
  type: CatalogType | "all";
  industry: CatalogIndustry | "all";
  onClear: () => void;
}) {
  const named = [
    type === "all" ? null : typeLabels[type].plural,
    industry === "all" ? null : industryLabels[industry],
  ].filter(Boolean) as string[];

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        {/* The "N things" tally came off on Dec 1 2026, with the
            homepage's "N builds" and the tools page's big numeral:
            Meg's instruction was to stop counting, and a filtered view
            reading "2 things" is the site telling a buyer how little
            is behind the door they just opened. The empty case is
            still handled further down, so a filter that matches
            nothing still says so rather than showing a blank grid. */}
        <h2 className="m-0 text-xl font-semibold tracking-tight text-[color:var(--cp-ink)]">
          {named.join(" · ")}
        </h2>
        <button
          type="button"
          onClick={onClear}
          className="min-h-11 cursor-pointer border-0 bg-transparent p-0 text-[13.5px] font-semibold text-[color:var(--cp-violet-ink)] hover:opacity-80"
        >
          <span aria-hidden="true">←</span> {catalogPage.browse.everything}
        </button>
      </div>

      {/*
        **The refusal shows whenever nothing matched both, even when the
        untagged group below is full.** Looked at in a browser first:
        `?type=marketing-tool&industry=childcare` rendered "0 things" and
        then, with no sentence between them, a heading reading "Works for
        any business" — which a visitor reads as the answer to what they
        asked rather than as the consolation beside it. Saying it outright
        costs one paragraph.
      */}
      {matched.length === 0 ? (
        <div className="mt-6 rounded-xl border border-[color:var(--cp-hairline-strong)] p-6">
          <h3 className="m-0 text-[16px] font-semibold text-[color:var(--cp-ink)]">
            {catalogBrowse.empty.heading}
          </h3>
          <p className="m-0 mt-1.5 max-w-xl text-[14px] leading-relaxed text-[color:var(--cp-muted)]">
            {catalogBrowse.empty.body}
          </p>
          <Link
            href={catalogPage.ask.href}
            className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-[color:var(--cp-ink)] px-5 text-[13.5px] font-semibold text-[color:var(--cp-on-ink)] no-underline hover:opacity-90"
          >
            {catalogPage.ask.cta}
          </Link>
        </div>
      ) : (
        <ul className="m-0 mt-5 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {matched.map((item) => (
            <Card key={item.id} item={item} />
          ))}
        </ul>
      )}

      {anyBusiness.length > 0 && (
        <section aria-labelledby="any-business" className="mt-12">
          <h3 id="any-business" className="m-0 text-[16px] font-semibold text-[color:var(--cp-ink)]">
            {catalogBrowse.anyBusiness.heading}
          </h3>
          <p className="m-0 mt-1 text-[13.5px] text-[color:var(--cp-muted)]">
            {catalogBrowse.anyBusiness.note}
          </p>
          <ul className="m-0 mt-4 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {anyBusiness.map((item) => (
              <Card key={item.id} item={item} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/* ── the two densities ──────────────────────────────────────────────── */

function SectionHead({
  id,
  label,
  blurb,
  action,
}: {
  id: string;
  label: string;
  blurb: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
      <div>
        <h2
          id={`sec-${id}`}
          className="m-0 text-xl font-semibold tracking-tight text-[color:var(--cp-ink)]"
        >
          {label}
        </h2>
        <p className="m-0 mt-1 text-[14px] text-[color:var(--cp-muted)]">{blurb}</p>
      </div>
      {action}
    </div>
  );
}

/* The sweeping view: every item as one dense row. */
function ListSection({
  id,
  label,
  blurb,
  items,
  total,
  onSeeAll,
}: {
  id: string;
  label: string;
  blurb: string;
  items: CatalogItem[];
  total: number;
  onSeeAll: () => void;
}) {
  return (
    <section aria-labelledby={`sec-${id}`} className="mt-11 scroll-mt-20">
      <SectionHead
        id={id}
        label={label}
        blurb={blurb}
        /*
          Only where there is more behind the door. A shelf whose every
          item is already on screen was offering "All 6 in Websites" above
          six rows of exactly those six, which is a link that promises
          something and then does nothing — and seven of them was a good
          part of why this page read as a maze.
        */
        action={
          total > items.length ? (
            <button
              type="button"
              onClick={onSeeAll}
              className="min-h-11 cursor-pointer border-0 bg-transparent p-0 text-[13.5px] font-semibold text-[color:var(--cp-violet-ink)] hover:opacity-80"
            >
              {catalogPage.seeAll(total, label)} <span aria-hidden="true">→</span>
            </button>
          ) : undefined
        }
      />
      <ul className="m-0 mt-4 grid list-none gap-x-8 p-0 lg:grid-cols-2">
        {items.map((item) => (
          <Row key={item.id} item={item} />
        ))}
      </ul>
    </section>
  );
}

/*
  The looking view: the same items, drawn at the size of the work.

  Its heading lives in the sticky bar above it, which is why this takes no
  label: one heading that travels with you beats a static one plus a bar
  repeating it.
*/
function CardSection({ id, blurb, items }: { id: string; blurb: string; items: CatalogItem[] }) {
  return (
    <section aria-labelledby={`sec-${id}`} className="mt-5">
      <p className="m-0 text-[14px] text-[color:var(--cp-muted)]">{blurb}</p>
      <ul className="m-0 mt-5 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {items.map((item) => (
          <Card key={item.id} item={item} />
        ))}
      </ul>
    </section>
  );
}

/*
  Styles, once: the one action, and the quieter link beside it.

  **`min-h-11`, not `min-h-9`.** Measured at 390px: every action on this
  page rendered 36px tall, under the 44px target this site builds to, on
  the width most of Meg's buyers arrive at. It is one number in three
  places because these three constants are where every action on the page
  gets its height.
*/
const ACTION =
  "inline-flex min-h-11 items-center text-[13px] font-semibold text-[color:var(--cp-violet-ink)] no-underline hover:opacity-80";
const ACTION_STRONG =
  "inline-flex min-h-11 items-center rounded-lg bg-[color:var(--cp-ink)] px-3.5 text-[13px] font-semibold text-[color:var(--cp-on-ink)] no-underline hover:opacity-90";
const QUIET =
  "inline-flex min-h-11 items-center text-[13px] font-medium text-[color:var(--cp-soft)] no-underline hover:text-[color:var(--cp-ink)]";

function TextLink({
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

function AskLink({ item, label, cls }: { item: CatalogItem; label: string; cls: string }) {
  return (
    <Link
      href={`/?offer=${item.offer}#contact`}
      onClick={() => {
        requestOffer(item.offer, `From the catalog: ${item.name}`);
        try {
          track("catalog_ask", { item: item.id, status: item.status });
        } catch {
          /* analytics is best-effort */
        }
      }}
      className={cls}
    >
      {label}
    </Link>
  );
}

/*
  At most two links per thing, and which is which is decided here rather
  than per renderer, so a row and a card cannot offer different next steps
  for the same item.

  A free thing's own action is opening it. Everything else is obtained by
  asking, so that is the action, and whatever can be looked at — the demo
  on this site, or the one running for somebody else — becomes the quiet
  link beside it.
*/
function Actions({ item, strong }: { item: CatalogItem; strong?: boolean }) {
  const verb = getAction[item.status];
  const free = item.status === "try";
  const action = free ? (item.primary ?? item.proof) : undefined;
  const beside = free ? item.proof : (item.primary ?? item.proof);

  return (
    <>
      {action ? (
        <TextLink link={action} label={verb} cls={strong ? ACTION_STRONG : ACTION} />
      ) : (
        <AskLink item={item} label={verb} cls={strong ? ACTION_STRONG : ACTION} />
      )}
      {beside && beside !== action && <TextLink link={beside} cls={QUIET} />}
    </>
  );
}

/*
  One row. The thumbnail is small and it is still the real capture the
  card uses — the picture earns its place by saying "this is a running
  screen" at a glance, which it does at 96px; what it stops doing is
  costing a third of a phone screen each.

  `chips` and `connects` are deliberately not drawn here. They are the
  detail of one item rather than a reason to choose it, and they are two
  taps away on the card.
*/
function Row({ item }: { item: CatalogItem }) {
  return (
    <li className="flex items-start gap-3.5 border-b border-[color:var(--cp-hairline)] py-3.5">
      {item.image && (
        <span className="relative block aspect-[16/10] w-[88px] shrink-0 overflow-hidden rounded-md border border-[color:var(--cp-hairline)] bg-[color:var(--cp-well)] sm:w-[104px]">
          <Image
            src={item.image}
            alt={`${item.name}, a real screen`}
            fill
            sizes="104px"
            className={item.fit === "contain" ? "object-contain p-1" : "object-cover object-top"}
          />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="m-0 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <span className="text-[14.5px] font-semibold leading-snug text-[color:var(--cp-ink)]">
            {item.name}
          </span>
          <span className="text-[12px] text-[color:var(--cp-faint)]">
            {availability[item.status]}
          </span>
        </p>
        <p className="m-0 mt-1 line-clamp-2 text-[13px] leading-snug text-[color:var(--cp-muted)]">
          {item.outcome}
        </p>
        <p className="m-0 mt-1 flex flex-wrap items-center gap-x-4">
          {/* The row's way into the detail page, first, for the card's
              reason: the sweeping view is where somebody decides which one
              to look at properly. */}
          <Link href={`/catalog/${item.id}`} className={ACTION}>
            {catalogBrowse.detailLabel}
          </Link>
          <Actions item={item} />
        </p>
      </div>
    </li>
  );
}

/*
  **One card shape, everywhere a card is drawn.**

  Nov 30 2026: type badge, title, the one-line spec, the best-fit tag, and
  one action link. In that order, on every card, in the grouped view and
  in the filtered one — because a grid whose cards carry different things
  in different places is a grid a visitor has to re-read rather than scan,
  and that was the state of this page when four rows had chips, five had a
  `connects` line and the rest had neither.

  What came off: `item.outcome`, `chips` and `connects`. Those are the
  detail of one thing rather than a reason to choose it, and they are now
  one tap away on /catalog/[slug], where there is room for them. What
  replaced them is `oneLineSpec`, which was written to be exactly this —
  ten to sixteen words, carrying no price.

  **No price, and nothing that could become one.** `item.price` is live
  data with one author and is not read here; /pricing is the one page that
  shows a figure.

  **The card is the link.** It was a tile with two links inside it, so the
  86% of its area that was picture and text did nothing when tapped. The
  whole card now goes to the detail page and the obtain action sits inside
  it as its own link, which is why the action is rendered as a nested
  anchor rather than a second tile-wide click target.
*/
function Card({ item }: { item: CatalogItem }) {
  return (
    <li className="cp-tile flex min-w-0 flex-col overflow-hidden !rounded-xl">
      <Link
        href={`/catalog/${item.id}`}
        className="flex min-w-0 flex-1 flex-col no-underline"
      >
        {item.image && (
          <span className="relative block aspect-[16/10] w-full overflow-hidden border-b border-[color:var(--cp-hairline)] bg-[color:var(--cp-well)]">
            <Image
              src={item.image}
              alt={`${item.name}, a real screen`}
              fill
              sizes="(min-width: 1280px) 280px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className={item.fit === "contain" ? "object-contain p-3" : "object-cover object-top"}
            />
          </span>
        )}
        <span className="flex flex-1 flex-col p-4">
          {/* 1 — what kind of thing. From `typeLabels` rather than the row's
              own `typeBadge`, which is deliberately absent on workbench
              rows; those are a text list elsewhere and never a card, so the
              map is simply the one that always has a word. */}
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="inline-flex items-center rounded-md border border-[color:var(--cp-hairline-strong)] px-2 py-0.5 text-[11px] font-medium text-[color:var(--cp-soft)]">
              {typeLabels[item.type].label}
            </span>
            <span className="text-[11.5px] text-[color:var(--cp-faint)]">
              {availability[item.status]}
            </span>
          </span>

          {/* 2 — the title. */}
          <span className="mt-2 block text-[15px] font-semibold leading-snug text-[color:var(--cp-ink)]">
            {item.name}
          </span>

          {/* 3 — the one-line spec. */}
          <span className="mt-1.5 block flex-1 text-[13px] leading-relaxed text-[color:var(--cp-muted)]">
            {item.oneLineSpec}.
          </span>

          {/* 4 — who it is for. */}
          <span className="mt-3 block text-[11.5px] font-medium text-[color:var(--cp-violet-ink)]">
            {item.bestFitLabel}
          </span>
        </span>
      </Link>

      {/* 5 — the action, outside the card-wide link so the two do not nest
          an anchor inside an anchor.

          `Details` points at the same place the card does, which costs a
          keyboard user one extra stop per card and is worth it: without a
          visible affordance, nothing on a tile carrying two other links
          says the tile itself goes anywhere, and the whole picture-and-
          title area reads as decoration. It is the solid action, so it is
          also the obvious thing to press. */}
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 border-t border-[color:var(--cp-hairline)] px-4 py-3">
        <Link href={`/catalog/${item.id}`} className={ACTION_STRONG}>
          {catalogBrowse.detailLabel}
        </Link>
        <Actions item={item} />
      </div>
    </li>
  );
}
