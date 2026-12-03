import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { siteNav } from "@/lib/content";
import StageTopBar from "@/components/stage/StageTopBar";
import Footer from "@/components/Footer";
import CommandPalette from "@/components/CommandPalette";
import StackedHeading from "@/components/StackedHeading";
import StackBuilder from "@/components/StackBuilder";
import { builderPage } from "@/lib/catalog";

/*
  /builder — pick the shape of a project, then hand it to the
  questionnaire.

  No prices and no timelines. See the note above `builderPage` in
  lib/catalog.ts: there is not one figure in the catalog, figures live on
  /pricing, and no row carries a timeline, so a total here would be a
  number nobody set on the page a buyer trusts most.
*/
export const metadata: Metadata = pageMeta({
  title: "Build your stack",
  description:
    "Pick a build to start from, or keep the site you have, and choose the pieces that fit. Carries your picks into the project questionnaire.",
  path: "/builder",
});

export default function BuilderPage() {
  return (
    <div className="cp cp-inner">
      <StageTopBar inFlow cta="book" nav={siteNav} here="Build your stack" bookHref="/?offer=call#contact" />

      <main>
        <section className="border-b border-[var(--cp-line)] pb-9 pt-8 md:pb-11 md:pt-12">
          <div className="mx-auto max-w-6xl px-6">
            <p className="m-0 text-[13px] font-medium text-[color:var(--cp-faint)]">
              Builder · pick the shape
            </p>
            <StackedHeading as="h1" lead={builderPage.title.lead} trail={builderPage.title.trail} />
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[color:var(--cp-muted)]">
              {builderPage.intro}
            </p>
          </div>
        </section>

        <section className="py-9 md:py-12">
          <div className="mx-auto max-w-6xl px-6">
            <StackBuilder />
          </div>
        </section>
      </main>

      <Footer />
      <CommandPalette />
    </div>
  );
}
