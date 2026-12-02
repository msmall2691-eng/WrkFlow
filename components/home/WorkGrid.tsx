"use client";

import { useEffect, useRef, useState } from "react";
import { services, work, type ServiceCategory } from "@/lib/content";

/*
  Candidate B — the work IS the navigation.

  One taxonomy, asked exactly once: the filter row below. Every card wears
  the same string the filter does, so the page has one vocabulary for "what
  kind of thing is this" rather than the two the current homepage carries
  4,000px apart.

  The labels are written as a buyer would describe their own situation, not
  as a discipline. `services[].title` is the studio's own wording and stays
  on /services; these are the plainer spelling Meg asked for.

  The card titles are `<strong>`, not headings: nine h3s would put the page
  over its eight-heading budget and a filtered grid is a list of items
  rather than nine sections of a document.

  **Every picture is a real capture, and the six live sites were re-shot
  for this page.** `V4_SHOTS` names them: a `-card` frame and a tall
  `-strip` of the same page, both reframed at capture time to clear the
  phone numbers, street addresses, QR codes and wifi credentials the old
  single-window shots carried. The three with no live URL — BrightBase,
  the turnover schedule, Instant Estimate — keep their existing capture
  and simply do not pan; a card that cannot scroll is a card that holds
  still, not a card that needs a fake strip.

  **The pan is what turns a contact sheet into a demo.** The frame is a
  fixed 16/10 window, the strip is the whole page inside it, and hover or
  keyboard focus walks it down and back. One duration, one curve, nothing
  but `transform`.

  **`<picture>` is load-bearing rather than tidy.** Its first source is
  `media="(prefers-reduced-motion: reduce)"`, so a visitor who asked for
  no motion is served the static card frame and the browser never fetches
  the strip at all. One request per card either way, and the reduced
  branch lands on a real end state instead of a cropped strip.
*/

/*
  The chip and card-eyebrow wording, read from `services[].short`
  rather than written here.

  **Dec 1 2026: this was a fourth spelling of the same four things.**
  It said "A website that gets you hired", "Quotes and online
  booking" and "Software a business runs on", while `lib/content.ts`
  already called them Websites, Quotes & booking and Custom software,
  and `lib/catalog.ts` had plain nouns of its own again. Meg read the
  homepage back and named this register as the thing she dislikes,
  and the eyebrow is where it was loudest: "A WEBSITE THAT GETS YOU
  HIRED" in capitals over four cards in a row, a sentence-shaped
  claim used as a category tag and then shouted.

  The precedent was already here. The note below this block records
  that "Tools talking to each other" went for the same reason, quoted
  back by Meg, and was replaced with the plainer "Integrations" — the
  fix was right and was applied to one chip out of four. Reading the
  canonical field is what applies it to all of them and stops a fifth
  spelling appearing.
*/
export const LABELS: Record<ServiceCategory, string> = Object.fromEntries(
  services.map((s) => [s.id, s.short]),
) as Record<ServiceCategory, string>;

const ORDER: ServiceCategory[] = ["websites", "leads", "software", "integrations"];

/*
  The re-shot captures, keyed by `work[].id`. They were keyed by
  `title`, which meant renaming a card silently dropped its capture:
  nothing failed, the picture just got worse. `WorkItem` carries an
  `id` now for exactly this. `strip` is the tall window; `h` is its own pixel
  height over its width, which the frame needs to know how far it may pan.
*/
export const V4_SHOTS: Record<string, { card: string; strip: string; ratio: number }> = {
  "maine-cleaning": {
    card: "/shots/v4/maineclean-card.webp",
    strip: "/shots/v4/maineclean-strip.webp",
    ratio: 4800 / 1800,
  },
  "keystone": {
    card: "/shots/v4/keystone-card.webp",
    strip: "/shots/v4/keystone-strip.webp",
    ratio: 2873 / 1800,
  },
  "remote-admin": {
    card: "/shots/v4/remote-admin-card.webp",
    strip: "/shots/v4/remote-admin-strip.webp",
    ratio: 4800 / 1800,
  },
  "nash": {
    card: "/shots/v4/nash-card.webp",
    strip: "/shots/v4/nash-strip.webp",
    ratio: 4680 / 1800,
  },
  "arrowhead": {
    card: "/shots/v4/arrowhead-card.webp",
    strip: "/shots/v4/arrowhead-strip.webp",
    ratio: 4800 / 1800,
  },
  /*
    **linx is the one capture framed to a slice of its page rather than
    the whole of it, and the reason is the rule the two stills below were
    cropped for.** The full-page shot carried the hero's demo bids
    ("Kit $140 · Dana $155 · Sam $160") and the fee-split block
    ($140 / $119 / $21) at sizes a visitor reads without trying. They are
    linx's own public illustration rather than leaked client data, and
    linx labels them made up in the same frame — but a legible price on
    mlinx.studio's front page is the thing this site has already decided
    twice to keep out of a capture, and "it was disclaimed somewhere in
    the picture" is not a defence that survives a crop or a thumbnail.

    So the strip is the contiguous run of the real page between those two
    blocks: the on-the-day section and the urgency ladder. It is still one
    uninterrupted capture, nothing is spliced, and no number in it is a
    price.
  */
  linx: {
    card: "/shots/v4/linx-card.webp",
    strip: "/shots/v4/linx-strip.webp",
    ratio: 1695 / 1800,
  },
};

/*
  **The two that could not be re-shot, hand-framed instead.** BrightBase
  and the turnover schedule have no public URL to point a browser at, so
  the first pass left them on their original captures and a reviewer
  called both of them exactly what Meg had: a smudge. "No URL" explains
  why they were not re-shot; it does not excuse leaving them unreadable,
  and the source files are 1600x1000, so there was room to crop rather
  than to shrink.

  Each is a region of its own capture at 2x, chosen so something is
  actually legible at 360px: BrightBase keeps the greeting, the one
  sentence that says what the app is for ("1 job still needs a cleaner")
  and the stat tiles; the schedule keeps the month calendar.

  **Both crops also remove things that should not have been on the page.**
  The schedule's left-hand phone carried two demo street addresses and
  all four pay figures, and the frame now holds only the right-hand one,
  so they are out of the asset rather than merely small. BrightBase's
  frame stops above the "Quote nudge" rows, the first of which reads
  "$380.00 · sent, not opened" beside a client name, because prices are
  off the site for now. Cropping is the fix that does not require
  retouching a real capture of a real system.

  These do not pan: a card that cannot scroll holds still rather than
  getting a fake strip.
*/
export const V4_STILLS: Record<string, string> = {
  /*
    Unquoted, so the rename to ids missed it and this card fell back
    to the full `work[].shot`: the uncropped capture carrying demo
    amounts and customer names the crop exists to keep off the page.
    Codex found it on #191. The test below now refuses any key here
    that is not a real work id, because a key that matches nothing
    fails by quietly showing the wrong picture.
  */
  brightbase: "/shots/v4/brightbase-card.webp",
  "turnover-sync": "/shots/v4/turnover-card.webp",
  /*
    **Instant Estimate was the one card still falling through to its
    original `work[].shot`, and that capture leaked.** The full-page
    maineclean screenshot shows the business's phone number twice and
    `office@mainecleaningco.com` once, at the size a visitor reads — on
    the one page whose whole argument is that these are real businesses,
    which is exactly what makes a real contact detail on it a real
    disclosure rather than a cosmetic blemish. It also made the card a
    second picture of the same site the feature already shows.

    Cropped to the estimator panel itself, at 2x, for the reason the two
    above it were: the subject of the card is the quote tool, so the
    frame is the quote tool.
  */
  "instant-estimate": "/shots/v4/instant-estimate-card.webp",
};

export default function WorkGrid() {
  const [only, setOnly] = useState<ServiceCategory | null>(null);
  const shown = work.filter((w) => w.shot && (only === null || w.category === only));

  /*
    ── the rail ──────────────────────────────────────────────────────

    **Why this stopped being a grid.** The work section measured 1356px
    of a 3090px page: forty-four per cent of the homepage and by a long
    way the tallest thing on it. Meg's note was that the page feels
    long and big and that the samples should move. Nine cards stacked
    three deep is the length; nine on a rail is one screen.

    **The markup is deliberately unchanged.** `ul.home-grid`,
    `li.home-card`, `a.home-hit` and `.home-label` are what the filter
    test, the category test and the shot-provenance tests all reach
    for, and renaming them would have meant rewriting nine passing
    tests to prove the same facts. This is presentation only: the
    cards are placed by transform around an active index.

    **Every card stays in the DOM and stays reachable.** The ones off
    centre are turned and pushed back, not hidden, not `inert`, not
    unmounted. Tab still walks all nine and focusing one brings it to
    the front, so the reading order and the visual order cannot
    disagree.
  */
  const [at, setAt] = useState(0);
  const rail = useRef<HTMLUListElement>(null);
  /*
    **The active card before the pointer touched anything.**

    Clicking a turned card focuses its link first and `click` only
    after, so `onFocusCapture` had already moved `at` onto that card by
    the time the click handler asked whether it was the active one.
    The answer was yes, the guard stood down, and the card navigated
    instead of coming forward — the exact behaviour the guard exists to
    stop, defeated by the focus handler sitting next to it. Codex found
    it on #189.

    Recorded on pointerdown, which runs before focus, so the decision
    is made against the selection the visitor could actually see.
  */
  const before = useRef<number | null>(null);

  /*
    **Whether the rail is a rail at all.**

    `prefers-reduced-motion: reduce` puts the cards back in a plain
    grid, and the stylesheet was the only thing that knew. The click
    handler went on treating every card but one as a background card
    to bring forward, so a reduced-motion visitor had to click a
    project twice to open it: once to "select" a card that was already
    fully visible and not going anywhere, once to follow the link.
    Codex found it on #189.

    The same fact now has one reader on each side of the boundary and
    they key on the same query, which is the closest CSS and
    JavaScript get to a single author. `false` on the server matches
    the markup that ships; the effect corrects it before paint.
  */
  const [calm, setCalm] = useState(false);
  useEffect(() => {
    const q = window.matchMedia("(prefers-reduced-motion: reduce)");
    const read = () => setCalm(q.matches);
    read();
    q.addEventListener("change", read);
    return () => q.removeEventListener("change", read);
  }, []);

  /* Filtering changes which cards exist, so the active index has to
     come back inside the new set or the rail opens on an empty slot. */
  useEffect(() => {
    setAt(0);
  }, [only]);

  const step = (d: number) =>
    setAt((n) => Math.min(shown.length - 1, Math.max(0, n + d)));

  /*
    **Focus follows the rail, so Enter opens what is on screen.**

    Arrowing with a card's link focused moved the rail and left focus
    behind: the front card said one project and Enter opened another,
    and enough presses pushed the focused link outside the rendered
    window, which loses focus to the body. Moving focus with the
    selection is what keeps the two from disagreeing — the same single
    author lesson as the tools page.

    Only when focus is already inside the rail: a filter press or a
    click elsewhere must not yank the page.
  */
  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    if (calm) return;
    const active = document.activeElement;
    if (!active || active === el || !el.contains(active)) return;
    el.querySelector<HTMLElement>('.home-card[data-at] .home-hit')?.focus();
  }, [at, calm]);

  return (
    <div className="wrap">
      <div className="home-filters" role="group" aria-label="Filter the work">
        <button
          type="button"
          className="home-chip"
          aria-pressed={only === null}
          onClick={() => setOnly(null)}
        >
          Everything
        </button>
        {ORDER.map((c) => (
          <button
            key={c}
            type="button"
            className="home-chip"
            aria-pressed={only === c}
            onClick={() => setOnly(c)}
          >
            {LABELS[c]}
          </button>
        ))}
      </div>

      {/*
        **Buttons, because a turned card is mostly underneath the one
        in front.** Only a sliver of each neighbour is actually
        clickable: the rest of its box sits behind the active card, so
        a pointer aimed at the middle of it hits the front card
        instead. Arrow keys already moved the rail and the slivers
        still work, but neither is visible, and a carousel whose only
        discoverable control is "guess that this drags" is a carousel
        most people look at once. Found by driving it rather than by
        reading it: the click landed on the wrong element.
      */}
      <div className="home-rail-ctl" hidden={calm}>
        <button
          type="button"
          className="home-rail-btn"
          onClick={() => step(-1)}
          disabled={at === 0}
          aria-label="Previous project"
        >
          ←
        </button>
        <span className="home-rail-pos" aria-hidden="true">
          {at + 1} / {shown.length}
        </span>
        <button
          type="button"
          className="home-rail-btn"
          onClick={() => step(1)}
          disabled={at >= shown.length - 1}
          aria-label="Next project"
        >
          →
        </button>
      </div>

      <ul
        className="home-grid home-rail"
        ref={rail}
        /* One control, one tab stop, arrows moving within it. */
        tabIndex={0}
        role="group"
        aria-label="Selected work. Use the left and right arrow keys to move along it."
        onKeyDown={(e) => {
          if (calm) return;
          const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
          if (!d) return;
          e.preventDefault();
          step(d);
        }}
      >
        {shown.map((w, idx) => {
          const href = w.caseStudy ? `/work/${w.caseStudy}` : w.page ?? w.url;
          const v4 = V4_SHOTS[w.id];
          const inner = (
            <>
              {v4 ? (
                /*
                  The window. `--pan` is how far the strip may travel: its
                  own height less the frame's, as a fraction of its own
                  height, so every card pans to its true bottom edge and
                  none pans past it into empty space.
                */
                <span
                  className="home-shot home-shot--pan"
                  style={
                    {
                      "--pan": `${(((v4.ratio - 0.625) / v4.ratio) * 100).toFixed(2)}%`,
                    } as React.CSSProperties
                  }
                >
                  <picture>
                    <source
                      media="(prefers-reduced-motion: reduce)"
                      srcSet={v4.card}
                    />
                    {/*
                      **A phone must not download a strip it can never
                      pan.** The pan is gated on `(hover: hover) and
                      (pointer: fine)` in the CSS, so on a touch device
                      these nine tall strips were 1.8MB fetched to render
                      a frame the card image already covers. That is the
                      opposite of what `brightbase-economy` asks for, and
                      Meg's buyers are on rural cell data.

                      The media query here is the same one that gates the
                      pan, so the asset and the behavior cannot drift: if
                      a device gets the strip it can pan it, and if it
                      cannot pan it never fetches it.
                    */}
                    <source
                      media="(hover: hover) and (pointer: fine)"
                      srcSet={v4.strip}
                    />
                    <img
                      src={v4.card}
                      alt={`${w.title}, a real screen`}
                      loading="lazy"
                      decoding="async"
                    />
                  </picture>
                </span>
              ) : (
                <span className="home-shot">
                  <img
                    src={V4_STILLS[w.id] ?? (w.shot as string)}
                    alt={`${w.title}, a real screen`}
                    loading="lazy"
                    decoding="async"
                  />
                </span>
              )}
              <span className="home-label">{LABELS[w.category]}</span>
              <strong className="home-title">{w.title}</strong>
              <span className="home-blurb">{w.blurb}</span>
            </>
          );
          return (
            <li
              key={w.id}
              className="home-card"
              /* `--o` is this card's distance from the active one. The
                 CSS turns that into a position, so one place decides
                 what an offset looks like. */
              style={{ ["--o" as string]: idx - at }}
              data-at={idx === at ? "" : undefined}
              /*
                **A window, because a card far from the front turns
                almost edge-on.** At four steps out it measured 13px
                wide and was still a link: an unhittable tap target,
                which the phone sweep caught. Cards outside the window
                are not rendered at all rather than shrunk, so there is
                no sliver to mis-tap and nothing invisible holding a
                place in the tab order. The buttons still step through
                every one of them.
              */
              data-near={Math.abs(idx - at) <= 2 ? "" : undefined}
              onFocusCapture={() => setAt(idx)}
              onPointerDownCapture={() => {
                before.current = at;
              }}
              onClick={(e) => {
                /* A turned card is a target to bring forward, not a
                   link to follow. Clicking the visible edge of a card
                   at the back and landing on another page is the thing
                   that makes a carousel feel broken. */
                const was = before.current ?? at;
                before.current = null;
                /* In the grid every card is a plain link again. */
                if (!calm && idx !== was) {
                  e.preventDefault();
                  setAt(idx);
                }
              }}
            >
              {href ? (
                <a href={href} className="home-hit">
                  {inner}
                </a>
              ) : (
                <span className="home-hit">{inner}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
