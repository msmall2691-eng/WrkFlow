import StudioHome from "@/components/studio/StudioHome";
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

export default function Home() {
  return <StudioHome />;
}
