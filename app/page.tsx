import CommandPalette from "@/components/CommandPalette";
import StudioHome from "@/components/studio/StudioHome";
import { siteCheckConfigured } from "@/lib/siteFindings";
import "./studio.css";

/*
  The homepage.

  **This is the design Meg built herself in Google AI Studio**
  (mlinx-studio.ai.studio), ported on 2026-12-05 and made live on her
  word, replacing the `.stage` page chosen in November. The account of
  how that one was picked is in CLAUDE.md and still stands; this one was
  picked the same way, by her looking at a complete page, with the
  difference that she built it.

  **Two standing promises were reversed to ship it, deliberately and with
  her sign-off**, and both had tests that said the opposite:

  - Prices were off the homepage. They are back, as a scope builder, and
    the promise is now narrower and stronger: every figure on this page
    has to exist in `lib/content.ts`. The old rule could be kept by
    saying nothing; this one cannot be kept by accident.
  - Every picture on the homepage was a real capture. Generated cover art
    is now allowed on product cards, on the condition that it is labelled
    and that the real capture is one flip behind it.

  Neither test was deleted. Both were rewritten to assert the new
  promise, which is the only honest way to move a line somebody drew on
  purpose: a rule that is merely removed is a rule nobody decided to
  stop keeping.

  **The page it replaces is not deleted.** Its components still exist
  under `components/home/` and `components/stage/`, and `app/home.css` is
  untouched, because six other routes carry `.cp-inner` whose token block
  answers to `.stage`. Removing any of it is its own change with
  `seam-check-before-removal` applied. `scripts/orphans.mjs` now reports
  more unreachable components than the fifty-three it reported on Dec 5;
  that is this change's doing and is expected.

  What changed on the way across from AI Studio is in
  `components/studio/StudioHome.tsx` and `ScopeBuilder.tsx`.
*/

/*
  **`siteCheckConfigured()` is read here and passed down, and the first
  attempt read it inside `StudioHome`.** That component is `"use
  client"`, and `process.env.PAGESPEED_API_KEY` does not exist in a
  browser bundle (Next inlines only `NEXT_PUBLIC_*`), so the call
  returned false on every render and the section Meg had just asked for
  silently never appeared. Nothing errored and the build was clean; it
  was found by looking at the page.

  It failed closed, which is the lucky direction. The same mistake on a
  gate that opens on a missing value would have put a form onto a page
  that cannot answer it, which is the exact failure `siteCheckConfigured`
  was written to prevent.

  Reading it in this server component also keeps the answer a server
  fact: the client is handed a boolean about whether the feature is
  available, and nothing about the key.
*/
export default function Home() {
  return (
    <>
      <StudioHome siteCheckOn={siteCheckConfigured()} />
      {/*
        **⌘K, which this page lost and ten other routes still have.**
        `CommandPalette` is mounted per route rather than in the layout,
        so replacing the homepage silently took the shortcut off `/`
        while `/services`, `/catalog`, `/industries`, `/turnover`,
        `/contact`, `/work/[slug]` and the rest kept it. A shortcut that
        works everywhere except the page most people land on is worse
        than one that works nowhere, because nobody learns it is gone.

        The page it replaced carries a note saying the palette is
        mounted there deliberately, after a candidate shipped without it
        and left the bar advertising a shortcut that did nothing. This
        is the same seam reached from the other side: nothing here
        advertises ⌘K, so it failed silently rather than visibly. A
        review bot found it on #196; `seam-check-before-removal` is the
        rule it belongs to, and the grep that would have caught it is
        for the component rather than for the feature.
      */}
      <CommandPalette />
    </>
  );
}
