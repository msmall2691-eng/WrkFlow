import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import StageTopBar from "@/components/stage/StageTopBar";
import Footer from "@/components/Footer";
import CommandPalette from "@/components/CommandPalette";
import LinxMark from "@/components/LinxMark";
import WelcomeBookReserve from "@/components/WelcomeBookReserve";
import { EARLY_CLIENT_LIMIT, earlyClientRateOpen, siteNav, welcomeBook } from "@/lib/content";
import StackedHeading from "@/components/StackedHeading";

const wb = welcomeBook;
const demoDomain = wb.demoUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");

export const metadata: Metadata = pageMeta({
  // The root template appends " · M Studio"; this used to add "| M Studio" too.
  title: "Digital Welcome Book for Short-Term Rentals",
  description:
    // No price in the description: this string is the search snippet and the
    // link preview, so a figure here is a figure in front of somebody who
    // has not opened the page. Prices live on /pricing only.
    "A digital welcome book your Airbnb guests actually open: check-in, WiFi, house manual, and your local picks on one link, plus a printable QR code. Built for you, yours to keep.",
  path: "/welcome-book",
  ogTitle: "Digital Welcome Book for Short-Term Rentals",
  ogDescription:
    "The check-in binder your guests actually open. Check-in, WiFi, house manual and local picks, on one link, yours to keep.",
});

export default function WelcomeBookPage() {
  return (
    <div className="cp cp-inner">
      <div className="relative overflow-hidden">
        <StageTopBar inFlow cta="book" nav={siteNav} here="Welcome book" bookHref="/?offer=call#contact" />

        {/* No pt-16: that cleared the fixed <Nav>, and the bar is in flow. */}
        <main className="relative z-10">
        {/*
          Hero.

          The `grid-bg` layer and the parked "WELCOME" HeroWordmark are gone.
          Both were the old look's way of filling a hero, and the aurora above
          is V2's; running all three together is three background treatments
          stacked on one screen, which is the opposite of the note Meg gave
          about the first V2 cut being too busy. /marketplace dropped its
          wordmark for the same reason. The LinxMark below still marks the
          page as part of the M Linx line.
        */}
        <section className="border-b border-[var(--cp-line)] py-16 md:py-24">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 lg:grid-cols-[1.05fr_1fr]">
            <div>
                              <div className="mb-5 flex items-center text-ink">
                  <LinxMark className="h-4 w-auto" />
                </div>
                <StackedHeading as="h1" face="serif" lead={wb.hero.headline} />
                              <p className="mt-6 max-w-xl text-[1rem] leading-relaxed text-muted">
                  {wb.hero.sub}
                </p>
                              {/*
                                The hero pill carried the figure, the word
                                "founding price" and the regular price struck
                                through. All three are gone.

                                The figures went because prices now live on
                                /pricing alone. The strike-through went for a
                                second reason that outlives this change: a
                                crossed-out number is only honest if the
                                higher price is what somebody pays once the
                                rate closes, and presenting it as a saving on
                                a landing page is the fake-urgency move the
                                site refuses. What is left is the rate's name
                                and the two terms a host actually asks about.
                              */}
                              <div className="mt-7 flex flex-wrap items-center gap-3">
                  {/* **Gated, because this page is the one most likely to be
                      shared.** The rate was named here unconditionally while
                      the only switch lived on the pricing page, so the
                      eleventh client would still have been met by "the first
                      10". One boolean in lib/content.ts now turns every
                      mention off at once, here and there. */}
                  {earlyClientRateOpen && (
                    <span className="inline-flex items-baseline gap-2 rounded-full border border-signal/40 bg-signal/10 px-4 py-2">
                      <span className="text-xs font-medium text-signal">
                        Early client rate
                      </span>
                      <span className="text-xs text-faint">
                        first {EARLY_CLIENT_LIMIT} clients
                      </span>
                    </span>
                  )}
                  <span className="text-xs text-faint">
                    one-time · yours to keep
                  </span>
                </div>
                              <div className="mt-8 flex flex-wrap gap-3">
                  <a
                    href="#reserve"
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-signal px-7 py-3.5 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5"
                  >
                    Get yours →
                  </a>
                  <a
                    href={wb.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-line px-7 py-3.5 text-sm font-semibold text-ink transition-colors hover:border-signal/50 hover:text-signal"
                  >
                    Explore the live demo
                  </a>
                </div>
            </div>

            {/* Live demo preview — the real welcome book, framed in a browser */}
                          <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_24px_60px_-30px_rgba(0,0,0,0.7)]">
                <div className="flex items-center gap-1.5 border-b border-line bg-base/60 px-3 py-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-line" />
                  <span className="h-2.5 w-2.5 rounded-full bg-line" />
                  <span className="h-2.5 w-2.5 rounded-full bg-line" />
                  <span className="ml-2 truncate rounded bg-surface px-2 py-0.5 font-mono text-[10px] text-faint">
                    {demoDomain}
                  </span>
                  <span className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-signal">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-signal motion-reduce:animate-none" />
                    Live
                  </span>
                </div>
                <div className="relative aspect-[16/11] bg-base">
                  <iframe
                    src={wb.demoUrl}
                    title={`${wb.demoName}, live welcome book`}
                    loading="lazy"
                    className="absolute left-0 top-0"
                    style={{
                      border: 0,
                      width: "200%",
                      height: "200%",
                      transform: "scale(0.5)",
                      transformOrigin: "top left",
                      pointerEvents: "none",
                    }}
                  />
                  <a
                    href={wb.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute inset-0"
                    aria-label={`Open ${wb.demoName} welcome book in a new tab`}
                  />
                </div>
                <p className="border-t border-line px-4 py-2.5 text-xs text-faint">
                  A real one · {wb.demoName}, Maine
                </p>
              </div>
          </div>
        </section>

        {/* What's included */}
        <section className="relative overflow-hidden border-b border-line py-16 md:py-20">
          <div className="relative mx-auto max-w-6xl px-6">
            <div className="mb-10 max-w-3xl">
                              <h2 className="display text-2xl text-ink sm:text-3xl md:text-4xl">
                  Everything a guest asks, before they ask.
                </h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {wb.includes.map((inc) => (
                <div key={inc} className="flex h-full items-start gap-3 rounded-xl border border-line bg-surface p-5">
                    <span
                      aria-hidden="true"
                      className="mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-signal/15 text-xs text-signal"
                    >
                      ✓
                    </span>
                    <p className="text-sm leading-relaxed text-muted">{inc}</p>
                  </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="relative overflow-hidden border-b border-line py-16 md:py-20">
          <div className="relative mx-auto max-w-6xl px-6">
            <div className="mb-10 max-w-3xl">
                              <h2 className="display text-2xl text-ink sm:text-3xl md:text-4xl">
                  Three steps, mostly on me.
                </h2>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {wb.steps.map((step) => (
                <div key={step.n} className="flex h-full flex-col rounded-2xl border border-line bg-surface p-6">
                    <span className="font-mono text-sm text-signal">{step.n}</span>
                    <h3 className="display-serif mt-3 text-lg text-ink md:text-xl">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{step.body}</p>
                  </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="relative overflow-hidden border-b border-line py-16 md:py-20">
          <div className="relative mx-auto max-w-4xl px-6">
            <div className="mb-10 max-w-3xl">
                              <h2 className="display text-2xl text-ink sm:text-3xl md:text-4xl">
                  Good questions.
                </h2>
            </div>
            <div className="divide-y divide-line rounded-2xl border border-line bg-surface/40">
              {wb.faqs.map((item) => (
                <details key={item.q} className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-left text-[1rem] font-medium text-ink transition-colors hover:text-signal md:p-6 md:text-lg [&::-webkit-details-marker]:hidden">
                      <span>{item.q}</span>
                      <span
                        aria-hidden="true"
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line font-mono text-[13px] leading-none text-faint transition-all duration-300 group-hover:border-signal/50 group-hover:text-signal group-open:rotate-45"
                      >
                        +
                      </span>
                    </summary>
                    <div className="px-5 pb-5 pt-0 text-sm leading-relaxed text-muted md:px-6 md:pb-6 md:text-[1rem]">
                      {item.a}
                    </div>
                  </details>
              ))}
            </div>
          </div>
        </section>

        {/* Reserve */}
        <section id="reserve" className="relative overflow-hidden py-16 md:py-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-signal/[0.05] blur-[130px]"
          />
          <div className="relative mx-auto max-w-2xl px-6">
            <div className="mb-8 text-center">
                              <h2 className="display text-2xl text-ink sm:text-3xl">
                  Want one for your place?
                </h2>
                              {/* Named, not priced, and written about the
                                  reader rather than the maker: the old
                                  sentence quoted a figure and said "me". */}
                              <p className="mx-auto mt-4 max-w-lg text-[1rem] leading-relaxed text-muted">
                  {earlyClientRateOpen
                    ? `The early client rate applies to the first ${EARLY_CLIENT_LIMIT} clients. `
                    : ""}
                  One-time, no monthly app fee, and the book is yours to keep. Send
                  a few details about your rental and the rest is handled.
                </p>
            </div>
                          <WelcomeBookReserve />
          </div>
        </section>
        </main>
      </div>
      <Footer />
      {/* The floating "DAYLIGHT" pill lived here. It overlapped content on
          every page and on a phone sat on top of the cards. The theme
          toggle is now a command in the ⌘K palette (lib/theme.ts), so
          nobody who picked Harbor is stranded in it. */}
      <CommandPalette />
    </div>
  );
}
