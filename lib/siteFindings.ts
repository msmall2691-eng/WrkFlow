/*
  Turning a Lighthouse result into things worth fixing.

  **Every finding here is measured, never written.** The title and the
  number come out of the audit Google actually ran against the visitor's
  own site: `audit.title` is Lighthouse's wording and `savingsMs` /
  `displayValue` are its measurements. Nothing in this file decides that
  a site is slow, and nothing invents a figure.

  The one thing authored here is `MEANS`, and it is deliberately a
  *definition of the audit* rather than a claim about anybody's site:
  "images are being sent larger than they are shown" is what that audit
  checks for, true of every site that fails it. A sentence like "this is
  costing you leads" would be the invented-outcome rule broken, so there
  is not one, and a finding with no entry in `MEANS` simply shows
  Lighthouse's own title on its own.

  **Why no model writes any of this.** A model handed a URL and asked
  what to improve produces plausible findings, which is the exact failure
  `CLAUDE.md` opens with: a week later nothing distinguishes an invented
  problem from a measured one. A model may phrase what Lighthouse
  measured. It may not decide what is wrong.
*/

export type FindingCategory = "speed" | "found" | "reach" | "trust";

export type Finding = {
  /* Lighthouse's audit id, e.g. "uses-responsive-images". */
  id: string;
  /* Lighthouse's own title for the audit, verbatim. */
  title: string;
  /* What the audit checks for, in plain words. Absent when this file has
     no entry for the audit, which is the honest default rather than a
     guess. */
  means?: string;
  /* Lighthouse's measurement, if it reported one: "1.2 s", "0.31". */
  measured: string | null;
  /* Lighthouse's own estimate of the time this would save, in ms. Only
     performance audits carry one. */
  savingsMs: number | null;
  category: FindingCategory;
};

export const categoryLabels: Record<FindingCategory, string> = {
  speed: "Speed",
  found: "Being found",
  reach: "Everyone can use it",
  trust: "Trust and basics",
};

/*
  Which Lighthouse category an audit belongs to decides the label. Read
  from the audit's own category membership where Lighthouse gives one,
  and otherwise from this list, so a new audit id lands in a sensible
  bucket rather than being dropped.
*/
const CATEGORY_OF: Record<string, FindingCategory> = {
  performance: "speed",
  seo: "found",
  accessibility: "reach",
  "best-practices": "trust",
};

/*
  Plain-English definitions of the audits that come up most. Each one
  says what the audit tests, which is true of any site failing it.
*/
const MEANS: Record<string, string> = {
  /*
    **Lighthouse 13 renamed most of what fails to an `-insight` family**,
    and this table was written against the older ids. Caught by running a
    real audit rather than the fixture: on example.com, five of six
    findings had no entry, so the homepage would have shown a contractor
    "Forced reflow" and "Network dependency tree". Not invented, which is
    the rule that matters, but useless, which is the point of the
    feature. The legacy ids below are kept because Lighthouse still ships
    them and they still fail on other sites.

    **Two spellings of three audits, because the id set moved again after
    the release notes were written.** The Lighthouse 13.0 notes name
    `use-cache-insight`, `interaction-to-next-paint-insight` and
    `lcp-phases-insight`; the real 13.6.0 capture in
    `e2e/fixtures/lighthouse-13-example-com.json` carries `cache-insight`
    and `forced-reflow-insight`, which appear in no published table at
    all. So the documented spelling and the observed one are both here.
    A table that maps an id to a sentence costs nothing for a key that
    never arrives, and the alternative is picking one of two and being
    wrong for whichever version a visitor's audit happens to run.

    `modern-http-insight` was missing outright. It is `uses-http2`
    renamed, the one row of that table nothing here covered, and a bot
    found it. Worth recording that the finding was narrower than the
    problem: looking for it turned up two of these entries as ids that
    were never observed in any capture and are not in the notes either,
    so they are kept only alongside their documented spellings rather
    than trusted on their own.
  */
  /* Three old audits in one: `redirects`, `server-response-time` and
     `uses-text-compression`. The sentence names all three causes,
     because a site that fails only on compression was being told its
     server is slow, which is a different problem and a different fix. */
  "document-latency-insight":
    "The first response is slow to arrive: a slow server, a redirect on the way, or HTML sent without compression.",
  "viewport-insight": "The page does not tell a phone how to size itself.",
  "inp-breakdown-insight": "The page is slow to react when somebody taps or clicks.",
  "duplicated-javascript-insight": "The same script is being downloaded more than once.",
  "render-blocking-insight": "Files loaded in the head hold up the first paint of the page.",
  "cls-culprits-insight": "Content moves around while the page is still loading.",
  "lcp-breakdown-insight": "The main thing on the page takes a while to appear.",
  "font-display-insight": "Text is invisible while a web font loads.",
  "legacy-javascript-insight": "Script is shipped that only very old browsers need.",
  "network-dependency-tree-insight": "Files load in a chain, each one waiting on the one before it.",
  "forced-reflow-insight": "Scripts keep making the browser re-measure the page while it loads.",
  "dom-size-insight": "The page is built from a very large number of elements.",
  "cache-insight": "Returning visitors download files they already have.",
  "lcp-discovery-insight": "The main image is found late, so it starts loading late.",
  "third-parties-insight": "Code from other companies makes up a large part of the load.",
  "image-delivery-insight": "Images could be sent smaller or in a lighter format.",
  "modern-http-insight": "The connection is not using a current version of HTTP.",
  /* The 13.0 spellings of three entries above. See the note at the top. */
  "use-cache-insight": "Returning visitors download files they already have.",
  "interaction-to-next-paint-insight": "The page is slow to react when somebody taps or clicks.",
  "lcp-phases-insight": "The main thing on the page takes a while to appear.",
  "link-text": "Some links have vague text like \"click here\" instead of saying where they go.",
  "uses-responsive-images": "Images are being sent bigger than they are ever shown.",
  "uses-optimized-images": "Images could be compressed further without looking different.",
  "modern-image-formats": "Images are in older formats that weigh more than WebP or AVIF.",
  "offscreen-images": "Images far down the page load before anybody scrolls to them.",
  "unminified-css": "Stylesheets still carry the spacing and comments written for people.",
  "unminified-javascript": "Scripts still carry the spacing and comments written for people.",
  "unused-css-rules": "Stylesheet rules are downloaded that this page never uses.",
  "unused-javascript": "Script is downloaded that this page never runs.",
  "render-blocking-resources": "Files in the head hold up the first paint of the page.",
  "largest-contentful-paint": "The main thing on the page takes a while to appear.",
  "cumulative-layout-shift": "Content moves around while the page is loading.",
  "total-blocking-time": "Scripts keep the page from responding to taps while it loads.",
  "server-response-time": "The server takes a while to send the first byte.",
  "uses-text-compression": "Text files are sent without compression.",
  "efficient-animated-content": "An animated GIF is doing a job a video file does far more cheaply.",
  "image-alt": "Images have no text alternative, so a screen reader skips them.",
  "color-contrast": "Some text is too close in color to what is behind it to read easily.",
  "link-name": "Some links have no readable text saying where they go.",
  "button-name": "Some buttons have no readable label.",
  "label": "Some form fields have no label attached to them.",
  "html-has-lang": "The page does not say what language it is in.",
  "meta-description": "The page has no description for search results to show.",
  "document-title": "The page has no title.",
  "is-crawlable": "Something on the page tells search engines not to list it.",
  "hreflang": "Language versions of the page are not declared properly.",
  "viewport": "The page does not tell a phone how to size itself.",
  "is-on-https": "The page is served without HTTPS.",
  "errors-in-console": "The page logs errors in the browser console.",
  "uses-http2": "The connection is not using HTTP/2.",
  "image-size-responsive": "Images are served at a size that does not suit the screen.",
  "font-display": "Text is invisible while a web font loads.",
};

/* Shapes of the bits of a Lighthouse result this reads. Deliberately
   loose: Lighthouse adds and renames audits, and an unexpected shape
   should drop one finding rather than throw. */
type RawAudit = {
  id?: string;
  title?: string;
  score?: number | null;
  scoreDisplayMode?: string;
  displayValue?: string;
  details?: { overallSavingsMs?: number };
};

export type RawLighthouse = {
  audits?: Record<string, RawAudit>;
  categories?: Record<string, { auditRefs?: { id: string }[] }>;
};

/* Lighthouse marks an audit it could not or need not run. None of these
   is a problem with the site, so none is a finding. */
const NOT_A_PROBLEM = new Set(["notApplicable", "informative", "manual", "error"]);

/* Below this an audit counts as failing. Lighthouse's own threshold for
   a green audit is 0.9. */
const FAILING = 0.9;

function categoryOfAudit(id: string, lh: RawLighthouse): FindingCategory {
  for (const [catId, cat] of Object.entries(lh.categories ?? {})) {
    if (cat.auditRefs?.some((r) => r.id === id)) {
      const mapped = CATEGORY_OF[catId];
      if (mapped) return mapped;
    }
  }
  return "trust";
}

/*
  The findings worth showing, worst first.

  **Ordered by what Lighthouse says it is worth, not by how bad the score
  looks.** An audit scoring 0 that saves 20ms is not the thing to fix
  first, and sorting on score alone puts it at the top. Audits carrying a
  savings estimate are ranked by it; the rest fall back to the score, so
  a missing meta description still surfaces on a site with no performance
  problems at all.
*/
export function findingsFrom(lh: RawLighthouse, limit = 3): Finding[] {
  /* `score` rides along for the sort and is dropped before returning:
     it ranks findings, it is not a number to show anybody. */
  const out: (Finding & { score: number })[] = [];

  for (const [id, audit] of Object.entries(lh.audits ?? {})) {
    const score = audit?.score;
    if (typeof score !== "number" || score >= FAILING) continue;
    if (audit.scoreDisplayMode && NOT_A_PROBLEM.has(audit.scoreDisplayMode)) continue;
    const title = audit.title;
    if (!title) continue;

    const savings = audit.details?.overallSavingsMs;
    out.push({
      id,
      title,
      means: MEANS[id],
      measured: audit.displayValue ?? null,
      savingsMs: typeof savings === "number" && savings > 0 ? Math.round(savings) : null,
      category: categoryOfAudit(id, lh),
      score,
    });
  }

  /* Anything Lighthouse costed goes above anything it did not, worst
     saving first; the uncosted remainder is ordered by how badly it
     failed. Without that second leg a site whose only problems are a
     missing title and no alt text would list them in whatever order
     `Object.entries` happened to produce. */
  out.sort((a, b) => {
    const aHas = a.savingsMs !== null;
    const bHas = b.savingsMs !== null;
    if (aHas && bHas) return b.savingsMs! - a.savingsMs!;
    if (aHas !== bHas) return aHas ? -1 : 1;
    return a.score - b.score;
  });

  /* `score` was only ever for the sort above. Dropped rather than
     returned, so no caller can put it on a screen as if it were one of
     Lighthouse's own four category scores, which is what a visitor
     would read a bare number as. */
  return out.slice(0, limit).map((f): Finding => {
    const { score, ...finding } = f;
    void score;
    return finding;
  });
}

/*
  Whether a check can run at all.

  Read on the server by the homepage so the band is never rendered into a
  page that cannot deliver it: an input that always answers "rate limited"
  is worse than no input, and that is exactly what the deployed site served
  until this shipped. It is here rather than in the route because a Next
  route module may only export its handlers and Next's own config keys.
*/
export function siteCheckConfigured(): boolean {
  return Boolean(process.env.PAGESPEED_API_KEY?.trim());
}
