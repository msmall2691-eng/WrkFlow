import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { siteNav } from "@/lib/content";
import StageTopBar from "@/components/stage/StageTopBar";
import Footer from "@/components/Footer";
import Contact from "@/components/Contact";
import CommandPalette from "@/components/CommandPalette";

/*
  /contact — the form on a page of its own.

  **It did not exist, and the catalog is what made that a gap.** Contact
  was a band at the bottom of the homepage, reached as
  `/?offer=call#contact`, which works perfectly for somebody already
  reading the homepage and is wrong for every link that is not. A detail
  page for one product cannot send a visitor to the foot of a different
  page and hope the hash lands; and a bare `#contact` on a route with no
  form is the dead end `lib/booking.ts` promises there are none of.

  **The homepage band is untouched and every existing link still works.**
  `app/page.tsx` still renders `<Contact variant="stage" />` with its own
  `id="contact"`, so `/?offer=call#contact` and `#contact` resolve exactly
  as before. This page renders the same component in its panel shell,
  which is the one `.cp-inner` can style: `.start`, the stage shell's
  layout, is scoped `.stage .start` in `app/globals.css`, so the homepage
  variant inside an inner page would have rendered its markup with none of
  its design. Reusing the component rather than forking it is the whole
  point — the request, the state machine, the honeypot, the Turnstile
  nonce and the five fields have one author.

  **`askIndustry` is the one thing this page adds**, and the reasoning for
  asking it here and nowhere else is on the prop.

  `?item=` and `?tier=` are read by the form through `lib/contactContext.ts`,
  so somebody arriving off /catalog/[slug] finds the thing they were
  looking at already named in the box. No price travels with it: the item's
  `oneLineSpec` is specified to carry none.
*/

export const metadata: Metadata = pageMeta({
  title: "Contact · start a project",
  description:
    "Describe the work, in whatever words fit. Every message is read personally, with a reply within a day. Southern Maine, clients anywhere.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <div className="cp cp-inner">
      {/* No `bookHref`: this page renders its own `#contact`, so the bar's
          call CTA has somewhere real to land. */}
      <StageTopBar inFlow cta="book" nav={siteNav} here="Contact" />
      <main>
        {/* The h1 the route owes a reader and a crawler. The form's own
            heading is an h2 inside the panel, which is where it has always
            been, so nothing in the component had to learn about this page. */}
        <h1 className="sr-only">Contact M Studio</h1>
        <Contact askIndustry />
      </main>
      <Footer />
      <CommandPalette />
    </div>
  );
}
