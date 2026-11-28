import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { siteNav } from "@/lib/content";
import { crm } from "@/lib/demo-crm";
import StageTopBar from "@/components/stage/StageTopBar";
import Footer from "@/components/Footer";
import CommandPalette from "@/components/CommandPalette";
import CrmDemo from "@/components/demo/CrmDemo";

/*
  /demo/crm — the office side of a service business, built rather than
  mocked up.

  The fourth demo, and the first one that is not the customer's view.
  /demo/shop is a catalog with a cart, /demo/studio reasons about time and
  /demo/directory finds one entry among many: all three are what a
  business's visitors see. This is what the owner sees, which is what most
  people asking for "a CRM" or "an app to run the business on" actually
  mean. Two screens, Flow and Requests, because the month calendar and the
  quote funnel the real product carries are pictures of data rather than
  things a visitor can do.

  Three decisions worth keeping:

  1. **It wears the studio's chrome, where the other three refuse it.**
     Those exist so a visitor can picture their own public site, so they
     drop `.cp`, the header and the footer on purpose. Nobody pictures
     their customers looking at their back office, so a fourth fictional
     brand palette here would buy nothing and cost the site a consistent
     header. The invented company lives in the content instead, and the
     banner says so before anything else renders.

  2. **The counters are computed from the state the columns render**, in
     one place in `CrmDemo`. A counter row typed as five literals is
     indistinguishable from this in a screenshot and is a mock-up the
     moment somebody answers a message and the number does not move.

  3. **The quote is arithmetic**, in `lib/demo-crm.ts`, off the beds,
     baths and sleeps on the card. A stored price would make the screen a
     picture of a quote rather than a quote.

  `robots: noindex`, like the other three, because the company in it is
  invented and should not turn up in search for anybody looking for a
  cleaner.

  `bookHref` because this page has no contact form of its own, which is
  the shape the dead-end-booking-CTA test exists to catch.
*/

export const metadata: Metadata = {
  ...pageMeta({
    title: `${crm.name} — demo CRM`,
    description:
      "A working CRM demo built by M Studio: the office side of a service business, with messages owed an answer, booked jobs and requests priced from the property. A fictional company, with nothing saved or sent.",
    path: "/demo/crm",
  }),
  robots: { index: false, follow: false },
};

export default function CrmDemoPage() {
  return (
    <div className="cp cp-inner">
      <div className="relative overflow-hidden">
        <StageTopBar inFlow cta="book" nav={siteNav} here="Demo CRM" bookHref="/?offer=call#contact" />
        <CrmDemo />
      </div>
      <Footer />
      <CommandPalette />
    </div>
  );
}
