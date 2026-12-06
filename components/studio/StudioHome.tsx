"use client";

import Link from "next/link";
import Contact from "@/components/Contact";
import { useMemo, useState } from "react";
import FlipCard from "./FlipCard";
import ScopeBuilder from "./ScopeBuilder";
import SiteCheckBand from "@/components/home/SiteCheckBand";
import StudioBand from "./StudioBand";
import StudioClip from "./StudioClip";
import {
  marketItems,
  siteCheck,
  services,
  siteMenu,
  siteNav,
  studioStats,
  work,
  type ServiceCategory,
} from "@/lib/content";
import CardArt from "./CardArt";
import Reveal from "./Reveal";

/*
  The homepage Meg built in Google AI Studio (mlinx-studio.ai.studio),
  ported. She built it herself and chose it over the page it replaces, so
  this follows the design closely and argues with it only where a repo rule
  says it must. Each of those is a comment, not a silent edit.

  **Five things changed on the way across, and the first two are rules.**

  1. **The estimate calculator's prices were invented.** See
     `ScopeBuilder.tsx`, which carries the whole account. Short version:
     $2,400 / $3,600 / $4,200 / $5,800 appear nowhere in `lib/content.ts`,
     whose real fixed prices are four ranges from $250 to $900.

  2. **The work grid used brand art as client-work cards.** On the live
     page The Maine Cleaning Company's card is the LINX reef render and
     Nash Construction's is a LINX title frame. Both are real clients with
     real captures already in this repo, so the cards read `work` and use
     `shot`. A generated picture standing in for a client's site is the
     fabricated-screenshot failure, arriving as a card instead of a file in
     `public/shots/`.

  3. **The voice.** The live copy says "our" and "we" throughout ("Test our
     live quote ... utilities", "we will respond within one business day").
     A solo founder writing as a company is the thing the voice rule names,
     so those are rewritten about the reader and the work.

  4. **One em dash** in the hero subhead, against the house rule.

  5. **The products show no prices.** `marketItems` carries a comment
     saying it is dormant data, that nothing renders its `price` strings
     today, and that the early-client rate is named only where
     `earlyClientRateOpen` can reach, precisely so a future caller does not
     wake a conditional claim by accident. This is that future caller. The
     design's product cards show a spec link rather than a price anyway, so
     following it and following the warning are the same move, and the
     prices stay on /marketplace where the gate lives.

  **What is ported faithfully** is everything else: the order of the
  sections, the hero split with the clip beside the headline, the two cuts,
  the marquee, the card geometry, the filter row, the scope builder's shape
  and the contact section's chips. Measured values live in `studio.css`.
*/

/*
  **Product names are shown without the "M Linx" prefix, on Meg's word:
  "stop the branding every card".** Six of the seven `marketItems` are
  named "M Linx <thing>", so the grid repeated the brand six times down
  one screen while the page already says it in the bar, the hero and the
  footer. A name that is mostly brand stops being a name.

  Stripped here rather than renamed in `lib/content.ts`, which is a
  deliberately smaller change than it looks: /marketplace and /catalog
  read the same array and have not been looked at in this light, so
  renaming the data would quietly rename them too. ONE function does the
  stripping so there is a single author for it, and the day the data is
  renamed this goes rather than being left to disagree with it.
*/
const unbranded = (name: string) => name.replace(/^M\s*Linx\s+/i, "");

const CUTS = [
  {
    id: "reef",
    label: "Reef Cut",
    src: "/ocean/video/logo-linx",
    poster: "/ocean/video/logo-linx-poster.webp",
    note: "Southern Maine daylight reef sequence",
    meta: "00:08 · LOOP",
  },
  {
    id: "abyssal",
    label: "Abyssal Cut",
    src: "/ocean/studio/title-abyssal",
    poster: "/ocean/studio/title-abyssal-poster.webp",
    note: "Dark field title sequence",
    meta: "00:08 · LOOP",
  },
] as const;

/* Card grounds for the four product lines. Art, not screenshots: these are
   generated pictures and they live in `public/ocean/`, never in
   `public/shots/`, which is captures of real systems only. */
const PRODUCT_ART = [
  "/ocean/studio/card-jelly-solo.webp",
  "/ocean/studio/card-jelly-bloom.webp",
  "/ocean/studio/card-jelly-red.webp",
  "/ocean/studio/card-coral.webp",
];

/*
  **The filter row's labels, and the row itself is built from `services`
  rather than listed here.** The port wrote all five rows out by hand,
  which reads as harmless and is the count-written-by-hand failure one
  surface over: a fifth `ServiceCategory` added to `lib/content.ts` would
  have had no door on the homepage, the grid would have rendered
  perfectly, and nothing anywhere would have said so.

  The `Record<ServiceCategory, string>` is what makes that impossible
  rather than merely unlikely: a new category is a type error here, at
  the point where somebody has to decide what to call it, instead of a
  missing chip nobody notices. The wording is short because it sits in a
  row on a phone; `services[].title` is the full sentence and lives on
  `/services`, which is where the studio makes that claim at length.
*/
export const STUDIO_FILTER_LABELS: Record<ServiceCategory, string> = {
  websites: "Websites",
  leads: "Booked work",
  software: "Software",
  integrations: "Integrations",
};

const FILTERS: { id: ServiceCategory | "all"; label: string }[] = [
  { id: "all", label: "All work" },
  ...services.map((s) => ({
    id: s.id as ServiceCategory,
    label: STUDIO_FILTER_LABELS[s.id as ServiceCategory],
  })),
];

export default function StudioHome({
  /* Whether a site check can run at all. Decided on the server in
     `app/page.tsx`, which is the only place it can be: see the note
     there. */
  siteCheckOn = false,
}: {
  siteCheckOn?: boolean;
}) {
  const [menu, setMenu] = useState(false);
  const [cut, setCut] = useState<string>(CUTS[0].id);
  const [filter, setFilter] = useState<ServiceCategory | "all">("all");

  const active = CUTS.find((c) => c.id === cut) ?? CUTS[0];

  /* Only work with a real capture reaches the grid. A card with no picture
     in a grid built out of pictures is a hole, and the alternative, giving
     it brand art, is the failure in note 2 above. */
  const shown = useMemo(
    () =>
      work.filter(
        (w) => Boolean(w.shot) && (filter === "all" || w.category === filter),
      ),
    [filter],
  );

  /* The product count is computed, never typed. The live page claims "6+"
     and the array holds seven. A number about evidence is read from the
     evidence, and it must count the cards actually on the page: the first
     cut of this rendered `slice(0, 6)` under a sentence saying seven,
     which is the same failure one step smaller. Everything in the array
     renders, so the count and the grid read the same thing. */
  const productCount = marketItems.length;

  return (
    <div className="std">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="bar">
        <div className="wrap">
          <Link href="/" className="brand">
            <span className="tile">
              <StudioClip
                src="/ocean/studio/mark-l"
                poster="/ocean/studio/mark-l.webp"
                threshold={0.2}
              />
            </span>
            Linx Studio
          </Link>
          {/*
            **"Main" and "Site menu" are the site's own words for these two
            navs, not this page's.** `SiteNav` has labelled the bar's inline
            link row "Main" and `StageTopBar` has labelled the hamburger's
            menu "Site" since they were written, and this port had them the
            other way round, with the row as "Site". A screen reader user
            moving between the homepage and `/services` would have heard the
            same two regions swap names, which is the nav-in-two-copies
            failure CLAUDE.md records arriving through the accessible name
            rather than through a missing link.
          */}
          <nav className="nav" aria-label="Main">
            {siteNav.map((n) => (
              <Link key={n.href} href={n.href}>
                {n.label}
              </Link>
            ))}
          </nav>
          <Link className="btn btn-solid btn-sm" href="#contact">
            Start a project
          </Link>
          {/*
            The way into the site, and it is not decoration. Below 900px
            the link row is hidden entirely, so without this the bar is a
            wordmark and one button and the whole site is unreachable from
            the header on the devices most of Meg's buyers use. That exact
            failure is written down in CLAUDE.md from the last header, and
            the first cut of this port reproduced it.

            **It is shown at every width**, unlike every other header
            here, because the row carries four doors and the menu carries
            seven. The note in `studio.css` has the reasoning. A test
            opens this menu and follows a link rather than asserting it
            rendered.
          */}
          <button
            type="button"
            className="menubtn"
            aria-expanded={menu}
            aria-controls="std-menu"
            aria-label={menu ? "Close menu" : "Open menu"}
            onClick={() => setMenu((v) => !v)}
          >
            <span />
            <span />
          </button>
        </div>
        {/*
            **`siteMenu`, not `siteNav`, and the difference is four doors.**
            This port rendered the sheet from `siteNav`, the bar's own
            four-item list, so Services, Demos, BrightBase and About could
            not be reached from the header at all: the homepage's menu led
            to a strictly smaller site than every other page's menu did.
            That is CLAUDE.md's "a link quietly disappears from half a
            site", reached by reading the wrong array rather than by
            keeping two copies. `siteMenu` is the flatter list `StageTopBar`
            has always used here, with its own note explaining why it is
            separate.
          */}
        {menu && (
          <nav className="sheet" id="std-menu" aria-label="Site">
            {siteMenu.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setMenu(false)}>
                {n.label}
              </Link>
            ))}
            <a href="#contact" onClick={() => setMenu(false)}>
              Start a project
            </a>
          </nav>
        )}
      </header>

      {/*
        **The skip link is not optional chrome, and it was dropped by
        the swap rather than decided against.** The November homepage
        carried one (`app/lab/stage-home/page.tsx`) and this design has
        no equivalent, so a keyboard-only visitor landing on `/` had to
        tab the whole sticky header — wordmark, four doors, the menu
        button and the CTA — before reaching any content.

        Two halves, and the second is the one a copy-paste would miss.
        `<main>` needs the target: without an id the link has nothing to
        jump to, which is `id="top"`'s failure one element over. And the
        `.skip` rule in `globals.css` is scoped `.stage`, so the element
        alone would be positioned `static` here: on screen, at the top
        of the page, reading "Skip to content" above the hero. Visible
        chrome nobody asked for is worse than the bug. `.std .skip` is
        written in `studio.css` against this design's own tokens, for
        the reason the site-check band's chrome was.
      */}
      <main id="main">
        {/* ---------- hero ---------- */}
        {/*
          **`id="top"` is load-bearing, not decoration, and this is the
          second time it has been dropped.** `CommandPalette`'s first
          entry is "Home", which runs `scrollToId("top")`; with no
          element of that id it falls back to `/#top`, which matches
          nothing either, so ⌘K's Home command does nothing for a
          visitor scrolled down the page.

          Codex caught it on #182 when the November homepage replaced
          `StageHero`, and again here on #196. The shape is identical
          both times and it is worth naming: mounting the palette so its
          ⌘K is not a dead control, and then not carrying the anchor its
          first command targets, is one failure in two steps. Adding a
          caller to a component means reading what that component's
          commands depend on.
        */}
        <section id="top" className="hero">
          <div className="wrap">
            <div className="hero-grid">
              <div>
                <p className="eyebrow">
                  Southern Maine <span className="dot">·</span> Custom software
                  <span className="dot">·</span> Digital systems
                </p>
                <h1>Websites, software &amp; systems you truly own.</h1>
                {/* The live subhead has an em dash. House rule is commas. */}
                <p className="lede">
                  Custom websites, live KPI dashboards and automated booking
                  flows for small businesses, built cleanly enough to hand
                  over and keep.
                </p>
                <div className="hero-cta">
                  <Link className="btn btn-solid" href="/marketplace">
                    See the range
                  </Link>
                  <a className="btn btn-ghost" href="#reel">
                    Watch the studio reel
                  </a>
                </div>
                <div className="hero-id">
                  <span className="tile">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/ocean/studio/mark-l.webp"
                      alt=""
                      width={42}
                      height={42}
                    />
                  </span>
                  <span>
                    <p>M Studio · mlinx.studio</p>
                    <p className="sub mono">
                      Southern Maine · clients anywhere.
                    </p>
                  </span>
                </div>
              </div>

              <div className="reel" id="reel">
                <StudioClip
                  key={active.id}
                  src={active.src}
                  poster={active.poster}
                />
                <div className="reel-cuts">
                  {CUTS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={c.id === cut}
                      onClick={() => setCut(c.id)}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                <div className="reel-foot">
                  <span>
                    <p>Linx Studio · {active.note}</p>
                    <p className="sub">
                      Brand sequence. Nothing here is a client system.
                    </p>
                  </span>
                  <span className="mono">{active.meta}</span>
                </div>
              </div>
            </div>

            {/* Real numbers, from `studioStats`. The live page's stat row
                was a different set; these are the ones the site already
                stands behind everywhere else. */}
            <div className="stats">
              {studioStats.map((s) => (
                <div key={s.label}>
                  <p className="v">{s.value}</p>
                  <p className="k">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- marquee ---------- */}
        <div className="strip" aria-hidden="true">
          <div className="strip-track">
            {[0, 1].map((pass) => (
              <span key={pass} style={{ display: "inline-flex", gap: 42 }}>
                {marketItems.map((m) => (
                  <span key={m.id}>
                    {unbranded(m.name)} <span className="dot">·</span>
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>

        {/* ---------- products ---------- */}
        <Reveal as="section" id="products">
          <div className="wrap">
            <div className="head">
              <div>
                <p className="eyebrow">
                  The range <span className="dot">·</span> Tools and
                  products
                </p>
                <h2>Pre-built digital systems ready to configure and own.</h2>
              </div>
              <p className="lede">
                Skip months of custom boilerplate. {productCount} of them,
                each one deployable into a workflow that already exists.
              </p>
            </div>
            {/* Brand art on the front, the real product behind it. Meg's
                call, and it is what makes the art honest here: a cover
                rather than a stand-in. `FlipCard` carries the rules,
                including that a card with no real capture gets no flip
                affordance at all. */}
            <div className="grid-3">
              {marketItems.map((m, i) => (
                <FlipCard
                  key={m.id}
                  product={{ ...m, name: unbranded(m.name) }}
                  art={PRODUCT_ART[i % PRODUCT_ART.length]}
                  index={i}
                />
              ))}
            </div>
          </div>
        </Reveal>

        <StudioBand />

        {/* ---------- scope builder ---------- */}
        <Reveal as="section" id="scope">
          <div className="wrap">
            <div className="head">
              <div>
                <p className="eyebrow">
                  Pricing <span className="dot">·</span> The real list
                </p>
                <h2>See what a piece of work actually costs.</h2>
              </div>
              <p className="lede">
                Pick what the business needs. Fixed-price jobs add up; bigger
                builds are quoted to scope and say so.
              </p>
            </div>
            <ScopeBuilder />
          </div>
        </Reveal>

        {/*
          **The site check, back on the homepage at Meg's word on Dec 5
          2026.** The AI Studio design has no equivalent section, so it
          dropped out when that design became the homepage and lived only
          at `/lab/stage-home`. It is a working tool a contractor can
          point at their own site and get a real Lighthouse score from,
          which is this file's "show the work" rule in its strongest
          form: not a picture of something built, something the visitor
          uses.

          It sits after the price list and before the work, because the
          question it answers ("what is wrong with what I have") is the
          one somebody has after seeing what things cost and before
          being shown somebody else's projects.

          **`siteCheckConfigured()` gates it, exactly as on the other
          page.** Without a PageSpeed key the endpoint cannot answer, and
          a form that always fails is worse than no form. The whole
          section is absent rather than disabled, because a disabled
          control is still a claim that the feature exists.

          **The component is reused, not reimplemented.** Everything
          about what it may say is in `SiteCheckBand` and
          `lib/siteFindings.ts`, including that no finding is invented
          and that Lighthouse's own developer titles never reach a
          visitor. A second copy styled for this page would be a second
          author on all of that. What `.std` supplies is the chrome.
        */}
        {siteCheckOn && (
          <Reveal as="section" id="check" className="rule">
            <div className="wrap">
              <div className="head">
                <div>
                  <p className="eyebrow">
                    {siteCheck.eyebrow} <span className="dot">·</span> Real
                    Lighthouse audit
                  </p>
                  <h2>{siteCheck.heading}</h2>
                </div>
                <p className="lede">{siteCheck.intro}</p>
              </div>
              <div className="card sc-card">
                <SiteCheckBand />
              </div>
            </div>
          </Reveal>
        )}

        {/* ---------- work ---------- */}
        <Reveal as="section" id="work" className="rule">
          <div className="wrap">
            <div className="head">
              <div>
                <p className="eyebrow">
                  Selected work <span className="dot">·</span> Real systems,
                  real businesses
                </p>
                <h2>Software built for real operations.</h2>
              </div>
              <div className="filters">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={filter === f.id}
                    onClick={() => setFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid-3">
              {shown.map((w) => (
                <article key={w.id} className="card">
                  <CardArt src={w.shot} />
                  <div className="card-body">
                    {/*
                      **The card says which category it is in, and the
                      filter row above is the reason.** The port rendered
                      `w.tag` alone, a free-text line like "Ops platform",
                      so a visitor who pressed "Websites" got a narrowed
                      grid with nothing on it confirming what it had
                      narrowed to, and the chip's word appeared nowhere on
                      the thing it selected. `WorkGrid` has carried the
                      category on each card since it was written, for this
                      reason: one question may not have two vocabularies.
                      The tag stays as the detail after it.
                    */}
                    <p className="tag">
                      <span className="cat">
                        {STUDIO_FILTER_LABELS[w.category]}
                      </span>
                      <span className="dot">·</span>
                      {w.tag}
                    </p>
                    <h3 style={{ marginTop: 8 }}>{w.title}</h3>
                    <p className="lede" style={{ marginTop: 8 }}>
                      {w.blurb}
                    </p>
                    <div className="card-foot">
                      <span>{w.stack?.[0] ?? ""}</span>
                      <Link href={`/work/${w.id}`}>Open the build</Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </Reveal>

        {/* ---------- services ---------- */}
        <Reveal as="section" id="services" className="rule">
          <div className="wrap">
            <div className="head">
              <div>
                <p className="eyebrow">
                  Services <span className="dot">·</span> Four doors
                </p>
                <h2>
                  From custom websites to back-office systems and targeted
                  fixes.
                </h2>
              </div>
              <p className="lede">
                Most people arrive wanting one of these. Pick the nearest and
                the scope comes back in writing.
              </p>
            </div>
            <div className="grid-2">
              {services.map((s) => (
                <article key={s.id} className="card">
                  <div className="card-body">
                    <p className="tag">
                      <span className="num">{s.index}</span>
                      <span className="dot">·</span>
                      {s.short}
                    </p>
                    <h3 style={{ marginTop: 10 }}>{s.title}</h3>
                    <p className="lede" style={{ marginTop: 8 }}>
                      {s.tagline}
                    </p>
                    <div className="card-foot">
                      <span>{s.kinds.slice(0, 2).join(" · ")}</span>
                      <Link href="/services">Request a scope</Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </Reveal>

        {/* ---------- contact ----------
            The real form, not a link to one. The port's first cut linked
            to /contact, which lost the homepage its conversion and left
            three smoke tests with no form to submit. `Contact`'s studio
            shell renders the same `EnquiryBody` the live homepage uses,
            so the fields cannot drift apart. */}
        <Contact variant="studio" />
      </main>

      <footer>
        <div className="wrap">
          <span className="brand" style={{ marginRight: 20 }}>
            Linx Studio
          </span>
          {siteNav.map((n) => (
            <Link key={n.href} href={n.href}>
              {n.label}
            </Link>
          ))}
          {/* About is not in `siteNav` and the homepage is the only way
              most visitors will find it, so the footer names it. There is
              a test that every finished, priced thing is clickable from
              here without a search box, and /about was the one this port
              dropped. */}
          <Link href="/about">About</Link>
          <span className="copy">© 2026 M Studio</span>
        </div>
      </footer>
    </div>
  );
}
