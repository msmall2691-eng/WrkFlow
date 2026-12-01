import Link from "next/link";
import { byType, typeLabels, typesPresent, type CatalogType } from "@/lib/catalog";

/*
  The four product lines, on the homepage.

  **Every word and every number here is read, not written.** The names and
  the one-line descriptions are `typeLabels` in `lib/catalog.ts`, which is
  the same source the catalog's own filter and its cards use, and the
  count under each one is `byType(...).length` over the real rows. A count
  is a claim about evidence (CLAUDE.md's first rule), so it is computed
  from the thing it counts or it is not shown.

  **The doors are filtered catalog URLs rather than four pages**, for the
  reason written above `siteNav`: /templates and its three siblings would
  each be the same query against the same rows. The nav's Catalog dropdown
  leads to exactly these four URLs, so the band and the bar cannot drift
  into two taxonomies.

  **No price.** Meg took every figure off everything but /pricing, and
  this is the band where one would feel natural, which is precisely why it
  carries none.

  Static markup. The only motion is the page's own one-shot reveal, which
  is `data-reveal` and lands on its end state under
  `prefers-reduced-motion`.
*/

/*
  **The order is written and the membership is not.** `typesPresent()`
  decides which lines render, so a type with no rows behind it never
  appears: there are four `CatalogType` values and three of them have
  work today, and a card for a type with nothing behind it is an empty
  shelf with a label on it. The day the first template lands it appears
  here and nothing has to be remembered.
*/
const ORDER: CatalogType[] = ["template", "plugin", "marketing-tool", "custom-build"];
const LINES = ORDER.filter((t) => typesPresent().includes(t));

export default function ProductLines() {
  return (
    <ul className="home-lines">
      {LINES.map((type) => {
        const t = typeLabels[type];
        return (
          /* No per-card delay written here: `components/stage/reveal.ts`
             writes `--d` itself, and a second author for the same custom
             property is how four cards end up on two stagger schemes. */
          <li key={type} data-reveal="">
            <Link href={`/catalog?type=${type}`} className="home-line">
              <span className="home-line-h">{t.plural}</span>
              <span className="home-line-b">{t.blurb}</span>
              {/*
                **Dec 1 2026: the count came off.** It read "5 builds",
                "2 builds", "21 builds", and Meg's instruction was to
                stop counting and stop making the site look small.
                She is right about what it was doing: a number is only
                impressive above some threshold a visitor sets, and
                below it the card argues against itself. The line
                still only renders when the type has work behind it,
                which is `typesPresent()`'s job above, so the honesty
                the count was carrying is kept and only the
                advertisement of smallness goes.
              */}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
