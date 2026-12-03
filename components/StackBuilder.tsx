"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  type CatalogItem,
  builderPage,
  typesPresent,
  listedItems,
  pairedWith,
  statusLabels,
  typeLabels,
} from "@/lib/catalog";

/*
  The stack builder. See the note above `builderPage` in lib/catalog.ts for
  why it shows no price and no timeline.

  It holds ids, not rows, so a renamed row breaks loudly at resolve time
  rather than carrying a stale name into somebody's questionnaire. The
  handoff is a query string on /intake, which the questionnaire merges
  into its own empty fields.
*/

const KEEP = builderPage.base.keep.id;

function Choice({
  checked,
  onToggle,
  title,
  spec,
  badge,
  status,
  recommended,
}: {
  checked: boolean;
  onToggle: () => void;
  title: string;
  spec: string;
  badge?: string;
  status?: string;
  recommended?: boolean;
}) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
        checked
          ? "border-[color:var(--cp-ink)] bg-[color:var(--cp-fill-strong)]"
          : "border-[color:var(--cp-hairline)] bg-[color:var(--cp-fill)] hover:border-[color:var(--cp-hairline-strong)]"
      }`}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        className="mt-1 h-4 w-4 shrink-0 accent-[color:var(--cp-ink)]"
      />
      <span className="block">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-[14.5px] font-semibold leading-snug text-[color:var(--cp-ink)]">
            {title}
          </span>
          {badge && (
            <span className="rounded-md border border-[color:var(--cp-hairline-strong)] px-2 py-0.5 text-[11px] font-medium text-[color:var(--cp-soft)]">
              {badge}
            </span>
          )}
          {status && <span className="text-[11.5px] text-[color:var(--cp-faint)]">{status}</span>}
          {recommended && (
            <span className="text-[11.5px] font-medium text-[color:var(--cp-violet-ink)]">
              Pairs with your pick
            </span>
          )}
        </span>
        <span className="mt-1 block text-[13px] leading-relaxed text-[color:var(--cp-muted)]">
          {spec}.
        </span>
      </span>
    </label>
  );
}

export default function StackBuilder() {
  /* `base` is one row id, or KEEP. */
  const [base, setBase] = useState<string>(KEEP);
  const [picked, setPicked] = useState<string[]>([]);

  /*
    **A foundation is a row whose first category is `websites`, which is
    six rows, not a type.** `type` was the first cut of this and it was
    wrong in a way only visible by looking at the page: `custom-build`
    plus `template` is twenty-one rows, so step one became a wall, and it
    offered "Data migration", "CRM setup & cleanup" and "Crew & staff
    mobile app" as things to *build on*, which is not what any of them
    is. The catalog already answers this question — its first category is
    where a card lives — so this asks it rather than inventing a second
    opinion about what a foundation is.
  */
  const bases = useMemo(() => listedItems.filter((i) => i.categories[0] === "websites"), []);
  /* Everything else is a piece, grouped by type so the list scans. Nothing
     is dropped: a row that is not a foundation is an addition. */
  const pieceGroups = useMemo(() => {
    const rest = listedItems.filter((i) => i.categories[0] !== "websites");
    return typesPresent()
      .map((type) => ({ type, items: rest.filter((i) => i.type === type) }))
      .filter((g) => g.items.length > 0);
  }, []);

  const keeping = base === KEEP;
  const baseItem = keeping ? undefined : listedItems.find((i) => i.id === base);

  /* Pairings for everything chosen, minus what is already chosen. Authored
     in the catalog via `pairedSlugs`, so this suggests nothing of its own. */
  const suggestions = useMemo(() => {
    const chosen = new Set([...(baseItem ? [baseItem.id] : []), ...picked]);
    const out = new Map<string, CatalogItem>();
    for (const id of chosen) {
      for (const p of pairedWith(id)) if (!chosen.has(p.id)) out.set(p.id, p);
    }
    return [...out.values()];
  }, [baseItem, picked]);

  const chosenItems = useMemo(
    () => [...(baseItem ? [baseItem] : []), ...picked.map((id) => listedItems.find((i) => i.id === id)!)],
    [baseItem, picked],
  );

  const toggle = (id: string) =>
    setPicked((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));

  /* The handoff. `keep` rides along so the sentence can say "keeping the
     current site" rather than silently dropping that choice. */
  const ids = [...(baseItem ? [baseItem.id] : []), ...picked];
  const query = new URLSearchParams();
  if (ids.length) query.set("stack", ids.join(","));
  if (keeping) query.set("keep", "1");
  const intakeHref = `/intake${query.toString() ? `?${query}` : ""}`;

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
      <div className="lg:col-span-8">
        {/* 1 — the foundation. */}
        <section>
          <h2 className="m-0 text-[17px] font-semibold text-[color:var(--cp-ink)]">
            {builderPage.base.heading}
          </h2>
          <p className="m-0 mt-1 text-[13.5px] text-[color:var(--cp-muted)]">
            {builderPage.base.body}
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                keeping
                  ? "border-[color:var(--cp-ink)] bg-[color:var(--cp-fill-strong)]"
                  : "border-[color:var(--cp-hairline)] bg-[color:var(--cp-fill)] hover:border-[color:var(--cp-hairline-strong)]"
              }`}
            >
              <input
                type="radio"
                name="base"
                checked={keeping}
                onChange={() => setBase(KEEP)}
                className="mt-1 h-4 w-4 shrink-0 accent-[color:var(--cp-ink)]"
              />
              <span className="block">
                <span className="block text-[14.5px] font-semibold leading-snug text-[color:var(--cp-ink)]">
                  {builderPage.base.keep.name}
                </span>
                <span className="mt-1 block text-[13px] leading-relaxed text-[color:var(--cp-muted)]">
                  {builderPage.base.keep.spec}.
                </span>
              </span>
            </label>

            {bases.map((item) => (
              <label
                key={item.id}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                  base === item.id
                    ? "border-[color:var(--cp-ink)] bg-[color:var(--cp-fill-strong)]"
                    : "border-[color:var(--cp-hairline)] bg-[color:var(--cp-fill)] hover:border-[color:var(--cp-hairline-strong)]"
                }`}
              >
                <input
                  type="radio"
                  name="base"
                  checked={base === item.id}
                  onChange={() => setBase(item.id)}
                  className="mt-1 h-4 w-4 shrink-0 accent-[color:var(--cp-ink)]"
                />
                <span className="block">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-[14.5px] font-semibold leading-snug text-[color:var(--cp-ink)]">
                      {item.name}
                    </span>
                    <span className="text-[11.5px] text-[color:var(--cp-faint)]">
                      {statusLabels[item.status].label}
                    </span>
                  </span>
                  <span className="mt-1 block text-[13px] leading-relaxed text-[color:var(--cp-muted)]">
                    {item.oneLineSpec}.
                  </span>
                </span>
              </label>
            ))}
          </div>
        </section>

        {/* 2 — the pieces. */}
        <section className="mt-10">
          <h2 className="m-0 text-[17px] font-semibold text-[color:var(--cp-ink)]">
            {builderPage.pieces.heading}
          </h2>
          <p className="m-0 mt-1 text-[13.5px] text-[color:var(--cp-muted)]">
            {builderPage.pieces.body}
          </p>

          {pieceGroups.map(({ type, items }) => (
            <div key={type} className="mt-6">
              <h3 className="m-0 text-[12px] font-semibold uppercase tracking-wider text-[color:var(--cp-soft)]">
                {typeLabels[type].plural}
              </h3>
              <p className="m-0 mt-0.5 text-[12px] leading-relaxed text-[color:var(--cp-faint)]">
                {typeLabels[type].blurb}
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3">
                {items.map((item) => (
                  <Choice
                    key={item.id}
                    checked={picked.includes(item.id)}
                    onToggle={() => toggle(item.id)}
                    title={item.name}
                    spec={item.oneLineSpec}
                    status={statusLabels[item.status].label}
                    recommended={suggestions.some((s) => s.id === item.id)}
                  />
                ))}
              </div>
            </div>
          ))}
        </section>
      </div>

      {/* 3 — what you picked. Sticky on a wide screen, in flow on a phone. */}
      <aside className="lg:col-span-4">
        <div className="lg:sticky lg:top-24">
          <div className="rounded-xl border border-[color:var(--cp-hairline-strong)] bg-[color:var(--cp-fill)] p-5">
            <h2 className="m-0 text-[15px] font-semibold text-[color:var(--cp-ink)]">
              {builderPage.review.heading}
            </h2>

            {chosenItems.length === 0 && !keeping ? (
              <p className="m-0 mt-2 text-[13px] leading-relaxed text-[color:var(--cp-muted)]">
                {builderPage.review.empty}
              </p>
            ) : (
              <ul className="m-0 mt-3 list-none p-0">
                {keeping && (
                  <li className="border-b border-[color:var(--cp-hairline)] py-2 text-[13.5px] text-[color:var(--cp-ink)]">
                    {builderPage.base.keep.name}
                  </li>
                )}
                {chosenItems.map((item) => (
                  <li
                    key={item.id}
                    className="border-b border-[color:var(--cp-hairline)] py-2 text-[13.5px] text-[color:var(--cp-ink)] last:border-b-0"
                  >
                    {item.name}
                  </li>
                ))}
              </ul>
            )}

            {suggestions.length > 0 && (
              <div className="mt-4 border-t border-[color:var(--cp-hairline)] pt-3">
                <p className="m-0 text-[12px] font-medium text-[color:var(--cp-faint)]">
                  {builderPage.review.pairedNote}
                </p>
                <p className="m-0 mt-1 text-[12.5px] leading-relaxed text-[color:var(--cp-muted)]">
                  {suggestions.map((s) => s.name).join(", ")}.
                </p>
              </div>
            )}

            <Link
              href={intakeHref}
              className="mt-5 inline-flex w-full items-center justify-center rounded-lg bg-[color:var(--cp-ink)] px-4 py-3 text-[13.5px] font-semibold text-[color:var(--cp-on-ink)] no-underline"
            >
              {builderPage.review.cta}
            </Link>
            <p className="m-0 mt-2.5 text-[11.5px] leading-relaxed text-[color:var(--cp-faint)]">
              {builderPage.review.note}
            </p>
          </div>

          <div className="mt-4 rounded-xl border border-[color:var(--cp-hairline)] p-4">
            <p className="m-0 text-[13px] font-semibold text-[color:var(--cp-ink)]">
              {builderPage.noPrices.heading}
            </p>
            <p className="m-0 mt-1 text-[12.5px] leading-relaxed text-[color:var(--cp-muted)]">
              {builderPage.noPrices.body}
            </p>
            <Link
              href={builderPage.noPrices.href}
              className="mt-2 inline-block text-[12.5px] font-semibold text-[color:var(--cp-violet-ink)] no-underline"
            >
              {builderPage.noPrices.cta} →
            </Link>
          </div>
        </div>
      </aside>
    </div>
  );
}
