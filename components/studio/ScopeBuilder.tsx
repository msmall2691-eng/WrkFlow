"use client";

import { useMemo, useState } from "react";
import { services, smallProjects } from "@/lib/content";
import { requestOffer } from "@/lib/offer";

/*
  The scope builder. This is the one part of the AI Studio homepage that is
  NOT a port, and the reason is the first rule in CLAUDE.md.

  **What the live page does.** Its "Live Estimate Summary" offers an Owned
  Marketing Site at $2,400, a Booking & Quote App at $3,600, a KPI Command
  Dashboard at $4,200 and a Custom Ops & CRM Portal at $5,800, plus $350 per
  extra view and add-ons at +$850, +$650 and +$450, and it prints a single
  total ($5,150 on load) and a duration (~5 WEEKS).

  **None of those figures exists anywhere in `lib/content.ts`.** Checked on
  2026-12-05: the real fixed prices in this repo are the four `smallProjects`
  ranges, $250 to $900, and everything larger is the string "Quoted to your
  scope". So the calculator was not quoting Meg's prices, it was quoting a
  number a model produced, to a contractor, on the page where they decide
  whether to call. "No made-up stats ... or outcome numbers, anywhere,
  including demos and placeholders" is the rule, and a working calculator is
  the most convincing possible place to break it.

  **What this does instead.** It reads `smallProjects` and sums the real
  ranges, so it answers with a RANGE rather than a total, and the big builds
  are selectable but contribute no figure: they carry the words
  `lib/content.ts` already uses for them. The precedent is linx's landing
  page, where the invented bids came off and the fee split computed from the
  server's own rate stayed, on the grounds that the honest answer to "what
  will this cost me" was the one that was already true.

  **The prices are parsed from the strings rather than retyped**, for the
  reason that file gives about components that type their own price: one
  that retypes a price is one that can disagree with the price list. If
  `smallProjects` is edited this moves with it, and if a price stops being a
  parseable range it falls back to being quoted rather than guessing.

  **The brief button hands the selection over, and until Dec 6 it did
  not.** It was an `<a href="#contact">` labelled "Send this as a brief",
  which scrolled to the form and dropped everything the visitor had just
  picked: they arrived at an empty box and had to retype their own scope,
  under a control whose label promised the opposite. A label that claims
  something the control does not do is the same failure as an invented
  number, one surface over.

  It uses the channel the site already has rather than a second one.
  `lib/offer.ts` carries a `quote` offer whose text reads "I built a
  quote on your calculator and I'd like to talk it through", and whose
  `text` field is documented there as the place "the quote calculator
  sends its actual estimate". That mechanism was built for this exact
  handover and this component simply was not using it. Found by a review
  bot on #196.

  There is deliberately **no timeline output**. The live page prints
  "~5 WEEKS", which is an outcome number about work nobody has scoped. What
  this repo actually promises is a written scope back within one business
  day (`lib/content.ts:65`), and that is what the note says.
*/

/** `"$250-$500"` gives `[250, 500]`. Anything else gives null, meaning quoted. */
function parseRange(price: string): [number, number] | null {
  const nums = [...price.matchAll(/\$([\d,]+)/g)].map((m) =>
    Number(m[1].replace(/,/g, "")),
  );
  if (nums.length === 0 || nums.some((n) => !Number.isFinite(n))) return null;
  return [nums[0], nums[nums.length - 1]];
}

const money = (n: number) => `$${n.toLocaleString("en-US")}`;

export default function ScopeBuilder() {
  /* Both lists read from the source of truth. `services` supplies the large
     builds, which are quoted rather than priced, so they are listed by the
     name the site already gives them instead of being invented as tiers. */
  const fixed = useMemo(
    () =>
      smallProjects.map((p) => ({
        key: p.offer,
        title: p.title,
        price: p.price,
        scope: p.scope,
        range: parseRange(p.price),
      })),
    [],
  );
  const quoted = useMemo(
    () => services.map((s) => ({ key: s.id, title: s.short || s.title })),
    [],
  );

  const [picked, setPicked] = useState<Set<string>>(new Set());
  const toggle = (k: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (!next.delete(k)) next.add(k);
      return next;
    });

  const chosenFixed = fixed.filter((f) => picked.has(f.key));
  const chosenQuoted = quoted.filter((q) => picked.has(q.key));
  const lo = chosenFixed.reduce((a, f) => a + (f.range?.[0] ?? 0), 0);
  const hi = chosenFixed.reduce((a, f) => a + (f.range?.[1] ?? 0), 0);
  const nothing = chosenFixed.length === 0 && chosenQuoted.length === 0;

  /*
    What travels to the contact form. Built from the same strings the
    panel renders rather than re-derived, so the brief and the screen
    cannot disagree about what was picked, and every figure in it is a
    `smallProjects` price for the reason the whole component exists.
  */
  const brief = [
    ...chosenFixed.map((f) => `- ${f.title} (${f.price})`),
    ...chosenQuoted.map((q) => `- ${q.title} (quoted to scope)`),
    chosenFixed.length > 0
      ? `\nFixed-price items come to ${lo === hi ? money(lo) : `${money(lo)} to ${money(hi)}`}.`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <div className="card sb">
      <div className="sb-pick">
        <p className="mono">1 · FIXED-PRICE WORK</p>
        <div className="sb-opts">
          {fixed.map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={picked.has(f.key)}
              onClick={() => toggle(f.key)}
              title={f.scope}
            >
              <span>{f.title}</span>
              <em className="mono">{f.price}</em>
            </button>
          ))}
        </div>

        <p className="mono sb-step2">2 · QUOTED TO SCOPE</p>
        <div className="sb-opts">
          {quoted.map((q) => (
            <button
              key={q.key}
              type="button"
              aria-pressed={picked.has(q.key)}
              onClick={() => toggle(q.key)}
            >
              <span>{q.title}</span>
              <em className="mono sb-q">Quoted</em>
            </button>
          ))}
        </div>
      </div>

      <div className="sb-out">
        <p className="mono">WHAT THAT COMES TO</p>
        {nothing ? (
          <p className="sb-total sb-empty">Pick what the business needs.</p>
        ) : (
          <>
            <p className="sb-total">
              {chosenFixed.length === 0
                ? "Quoted"
                : lo === hi
                  ? money(lo)
                  : `${money(lo)} to ${money(hi)}`}
            </p>
            <ul className="sb-lines">
              {chosenFixed.map((f) => (
                <li key={f.key}>
                  <span>{f.title}</span>
                  <em className="mono">{f.price}</em>
                </li>
              ))}
              {chosenQuoted.map((q) => (
                <li key={q.key}>
                  <span>{q.title}</span>
                  <em className="mono sb-q">Quoted to scope</em>
                </li>
              ))}
            </ul>
          </>
        )}

        {/*
          The sentence that keeps the control honest. It is not a
          disclaimer bolted on: a builder that adds up real prices still
          produces a figure somebody will read as a quote, and only the
          four fixed ones can be added at all.
        */}
        <p className="sb-note">
          These are the real fixed prices from the price list. Anything
          larger is quoted to your scope, so it is listed rather than added
          up. A written scope comes back within one business day.
        </p>

        {/*
          The anchor still does the scrolling; `requestOffer` is what
          makes the form arrive filled in. Disabled with nothing picked,
          because "send this as a brief" with an empty selection is a
          button that promises to carry something that does not exist.
        */}
        <a
          className="btn btn-solid"
          href="#contact"
          aria-disabled={nothing || undefined}
          onClick={(e) => {
            if (nothing) {
              e.preventDefault();
              return;
            }
            requestOffer("quote", brief);
          }}
        >
          Send this as a brief
        </a>
      </div>
    </div>
  );
}
