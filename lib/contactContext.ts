import { findBySlug } from "@/lib/catalog";
import { ladderRungs, type LadderRung } from "@/lib/content";
import { OFFERS, type OfferKey } from "@/lib/offer";

/*
  **What a visitor was looking at, carried into the contact form.**

  /catalog/[slug] sends somebody to `/contact?item=<slug>`, and the point
  of that link is that the box opens with the thing already named. Before
  this, every route into the form arrived blank except `?offer=`, so
  anybody coming off a detail page retyped the name of what they had just
  read — and the inbox got "interested in the booking thing" with no way
  to tell which booking thing.

  Three rules, and each one is why this is a module rather than a few
  lines inside the form.

  **One: the offer is the item's own.** Every `CatalogItem` already
  carries an `OfferKey`, so a link needs no second parameter to get the
  lead attributed: the hidden `offer` input is filled from the row, and
  `app/api/contact/route.ts` labels it from the map it already has. No
  new field, no schema change, nothing to keep in step.

  **Two: nothing unrecognised is ever echoed.** `?item=` is resolved
  through `findBySlug`, which already refuses an unknown slug *and* an
  unbuilt one, and `?tier=` is matched against `ladderRungs`. A value
  that resolves to nothing is dropped rather than printed, because a
  query string pasted straight into a textarea is a stranger writing the
  first line of somebody's message to Meg.

  **Three: it names no price.** The item's `oneLineSpec` is specified to
  carry none and `price` is deliberately not read here, so this handoff
  cannot put a figure on a page that is not /pricing.
*/

/** The composed opening, or null when the URL named nothing usable. */
export type ContactContext = { offer: OfferKey | null; message: string };

function isRung(v: string | null): v is LadderRung {
  return !!v && ladderRungs.some((r) => r.id === v);
}

export function contactContext(search: URLSearchParams): ContactContext | null {
  const item = findBySlug((search.get("item") ?? "").trim());
  const rung = search.get("tier")?.trim() ?? null;
  const tier = isRung(rung) ? ladderRungs.find((r) => r.id === rung)! : null;

  if (!item && !tier) return null;

  const lines: string[] = [];
  if (item) {
    /* The opener the offer already owns, so a lead off a detail page reads
       the same as the same lead off the service it belongs to. */
    lines.push(OFFERS[item.offer]);
    lines.push("");
    lines.push(`Looking at: ${item.name}. ${item.oneLineSpec}.`);
  }
  if (tier) {
    if (lines.length) lines.push("");
    lines.push(`Closest fit: ${tier.label}. ${tier.note}`);
  }

  return { offer: item?.offer ?? null, message: lines.join("\n") };
}

/*
  **The one question the form asks that the message cannot be trusted to
  answer**, and the four answers are the ones Meg sells to rather than the
  five `CatalogIndustry` values.

  They are not the same list on purpose. `CatalogIndustry` is evidence —
  a value there means a shipped build is in that trade — and this is a
  visitor describing themselves, so it needs an "Other" that the evidence
  list must never have, and it does not need `professional-services` and
  `childcare` as separate doors when "Other" collects both honestly.

  **The answer travels in the message, not in a field of its own.** The
  API validates a fixed set of keys and `storeLead` writes a fixed set of
  columns, so a fifth input named `industry` would post, pass, and be
  dropped on the floor: the visitor answers a question and nobody ever
  reads it. Writing it into the message means it is stored with the lead,
  emailed with the lead, and visible on screen as part of what is being
  sent, which is the version with no silent gap in it.
*/
export const contactIndustries = [
  "Cleaning Company",
  "Short-Term Rental",
  "Home Services",
  "Other",
] as const;

export type ContactIndustry = (typeof contactIndustries)[number];

/** The line the selector writes at the top of the message. */
export const INDUSTRY_PREFIX = "Business type:";

export function industryLine(value: string): string {
  return `${INDUSTRY_PREFIX} ${value}`;
}
