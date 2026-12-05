"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import FlipCard from "./FlipCard";
import ScopeBuilder from "./ScopeBuilder";
import StudioClip from "./StudioClip";
import {
  marketItems,
  services,
  siteNav,
  studioStats,
  work,
  type ServiceCategory,
} from "@/lib/content";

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

const FILTERS: { id: ServiceCategory | "all"; label: string }[] = [
  { id: "all", label: "All work" },
  { id: "websites", label: "Websites" },
  { id: "software", label: "Software" },
  { id: "leads", label: "Booked work" },
  { id: "integrations", label: "Integrations" },
];

export default function StudioHome() {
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
          <nav className="nav" aria-label="Site">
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
            The phone's way in, and it is not decoration. Below 900px the
            link row is hidden, and without this the bar is a wordmark and
            one button: the whole site unreachable from the header on the
            devices most of Meg's buyers use. That exact failure is written
            down in CLAUDE.md from the last header, and the first cut of
            this port reproduced it. A test opens this menu and follows a
            link rather than asserting it rendered.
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
        {menu && (
          <nav className="sheet" id="std-menu" aria-label="Site menu">
            {siteNav.map((n) => (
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

      <main>
        {/* ---------- hero ---------- */}
        <section className="hero">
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
                    Explore M Linx products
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
                    {m.name} <span className="dot">·</span>
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>

        {/* ---------- products ---------- */}
        <section id="products">
          <div className="wrap">
            <div className="head">
              <div>
                <p className="eyebrow">
                  M Linx marketplace <span className="dot">·</span> Modular
                  software &amp; tools
                </p>
                <h2>Pre-built digital systems ready to configure and own.</h2>
              </div>
              <p className="lede">
                Skip months of custom boilerplate. {productCount} products,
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
                  product={m}
                  art={PRODUCT_ART[i % PRODUCT_ART.length]}
                  index={i}
                />
              ))}
            </div>
          </div>
        </section>

        <div
          className="band"
          style={{ backgroundImage: "url(/ocean/studio/divider-current.webp)" }}
          aria-hidden="true"
        />

        {/* ---------- scope builder ---------- */}
        <section id="scope">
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
        </section>

        {/* ---------- work ---------- */}
        <section id="work" className="rule">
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
                  <div
                    className="card-art"
                    style={{ backgroundImage: `url(${w.shot})` }}
                  />
                  <div className="card-body">
                    <p className="tag">{w.tag}</p>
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
        </section>

        {/* ---------- services ---------- */}
        <section id="services" className="rule">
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
        </section>

        {/* ---------- contact ---------- */}
        <section id="contact" className="rule">
          <div className="wrap">
            <div className="head">
              <div>
                <p className="eyebrow">
                  Contact <span className="dot">·</span> Direct to Meg
                </p>
                <h2>What does the business need next?</h2>
              </div>
              <p className="lede">
                A complete custom website, an M Linx dashboard, or a one-page
                quote embed. Describe it and a clear scope and timeline come
                back within one business day.
              </p>
            </div>
            <div className="grid-2">
              <div className="card">
                <div className="card-body">
                  <p className="mono">REACH THE STUDIO</p>
                  <p style={{ marginTop: 14, fontSize: "1.1rem" }}>
                    <a href="mailto:contact@mlinx.studio">
                      contact@mlinx.studio
                    </a>
                  </p>
                  <p className="lede" style={{ marginTop: 6 }}>
                    <a href="tel:+12074329492">(207) 432-9492</a> · Southern
                    Maine
                  </p>
                  <div className="card-foot">
                    <span>Answers, then a written scope</span>
                    <span className="num">24 HRS</span>
                  </div>
                </div>
              </div>
              <div className="card">
                <div className="card-body">
                  <p className="mono">WHAT IT IS</p>
                  <div className="chips">
                    {services.map((s) => (
                      <span key={s.id} className="chip">
                        {s.short}
                      </span>
                    ))}
                  </div>
                  <p className="lede" style={{ marginTop: 18 }}>
                    Direct consultation with Meg. Southern Maine, clients
                    anywhere.
                  </p>
                  <div style={{ marginTop: 18 }}>
                    <Link className="btn btn-solid" href="/contact">
                      Send a project brief
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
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
          <span className="copy">© 2026 M Studio</span>
        </div>
      </footer>
    </div>
  );
}
