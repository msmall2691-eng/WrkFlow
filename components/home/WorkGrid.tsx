"use client";

import { useState } from "react";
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
  The re-shot captures, keyed by `work[].title` because `WorkItem` has no
  id and inventing one here would be a second author for something
  lib/content.ts owns. `strip` is the tall window; `h` is its own pixel
  height over its width, which the frame needs to know how far it may pan.
*/
const V4_SHOTS: Record<string, { card: string; strip: string; ratio: number }> = {
  "The Maine Cleaning Co.": {
    card: "/shots/v4/maineclean-card.webp",
    strip: "/shots/v4/maineclean-strip.webp",
    ratio: 4800 / 1800,
  },
  "The Keystone House": {
    card: "/shots/v4/keystone-card.webp",
    strip: "/shots/v4/keystone-strip.webp",
    ratio: 2873 / 1800,
  },
  "The Remote Admin": {
    card: "/shots/v4/remote-admin-card.webp",
    strip: "/shots/v4/remote-admin-strip.webp",
    ratio: 4800 / 1800,
  },
  "Nash Construction": {
    card: "/shots/v4/nash-card.webp",
    strip: "/shots/v4/nash-strip.webp",
    ratio: 4680 / 1800,
  },
  "Arrowhead Explorers": {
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
const V4_STILLS: Record<string, string> = {
  BrightBase: "/shots/v4/brightbase-card.webp",
  "Turnover scheduling": "/shots/v4/turnover-card.webp",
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
  "Instant Estimate": "/shots/v4/instant-estimate-card.webp",
};

export default function WorkGrid() {
  const [only, setOnly] = useState<ServiceCategory | null>(null);
  const shown = work.filter((w) => w.shot && (only === null || w.category === only));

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

      <ul className="home-grid">
        {shown.map((w) => {
          const href = w.caseStudy ? `/work/${w.caseStudy}` : w.page ?? w.url;
          const v4 = V4_SHOTS[w.title];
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
                    src={V4_STILLS[w.title] ?? (w.shot as string)}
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
            <li key={w.title} className="home-card">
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
