import StudioHome from "@/components/studio/StudioHome";
import "../../studio.css";

/*
  The AI Studio homepage, ported, at a route rather than at `/`.

  **It is here rather than live because swapping it turns 29 smoke tests
  red, and about half of those are promises rather than selectors.** The
  full account is in the commit and in CLAUDE.md. The two that are Meg's
  decision rather than a fix:

  - `the homepage states no price and claims no volume` says, in its own
    words, "while prices are off the site". That was a deliberate product
    decision. This design's scope builder puts prices back on the
    homepage, with real figures, which is a reversal of it rather than a
    bug in either.
  - `every picture on the homepage is a real capture of something real`.
    The flip cards put generated cover art on the homepage for the first
    time, labelled "Cover art", with the real capture one flip behind it.
    That is a reversal of the same kind.

  And one is a genuine regression the port caused: the live homepage
  embeds `<Contact />`, and this page links to `/contact` instead, so
  three tests about a form submitting and confirming fail because there
  is no form. That one is mine to fix, not a decision.

  Leaving the page live and the suite red was the other option and is the
  one this repo's merge rule forbids: green is a gate, and quarantining
  the tests that disagree with a redesign is how a promise gets dropped
  without anybody deciding to drop it.
*/

export default function StudioLab() {
  return <StudioHome />;
}
