import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import StageTopBar from "@/components/stage/StageTopBar";
import { siteNav, turnBoard } from "@/lib/content";
import Footer from "@/components/Footer";
import CommandPalette from "@/components/CommandPalette";
import TurnoverPlanner from "@/components/TurnoverPlanner";
import StackedHeading from "@/components/StackedHeading";

/*
  V2 pass. The usual wrapper: `.cp` redefines the old token names in its own
  scope, so TurnoverPlanner takes the V2 palette without being touched.

  `display`, not `display-serif`, on the h1. This page's only other headings
  come from TurnoverPlanner and are set in the panel's own face, so a Fraunces
  h1 would be the single serif on the page. /services keeps Fraunces because
  every heading under it is already Fraunces; the opposite is true here.

  `bookHref` is set because this page renders no Contact; e2e/smoke.spec.ts
  covers the route.
*/
export const metadata: Metadata = pageMeta({
  title: "Turnover Planner for Short-Term Rentals",
  description:
    "Paste your Airbnb or Vrbo calendar and get the cleaning schedule it implies, with same-day turnarounds flagged. Free, nothing stored.",
  path: "/turnover",
});

/*
  Answered from the code, not from the roadmap. Each one was checked
  against what `TurnoverPlanner` and `/api/turnover` actually do today.
*/
const FAQ: { q: string; a: string }[] = [
  {
    q: "Is it really free?",
    a: "Yes. No card, no account, and no limit on how many times you use it. If you want the schedule to keep itself up to date and alert your cleaner, that is Turn Board, below.",
  },
  {
    q: "Which calendars work?",
    a: "Any booking calendar that publishes an .ics link, which is Airbnb, Vrbo and Booking.com among others. Paste the link, or paste the file's contents if your platform only lets you download it.",
  },
  {
    q: "Do my cleaners need an account?",
    a: "Not for this planner, and not with Turn Board either: a cleaner gets a private schedule link that works on any phone, no app and no password.",
  },
  {
    q: "I clean for several hosts. Does Turn Board work for me?",
    a: "Yes. The account does not have to be the host's. Ask each client for the calendar export link from Airbnb or Vrbo, add their rentals under their name, and the schedule shows every client's turnovers together, with a filter for one client at a time. More than one rental needs Pro.",
  },
  {
    q: "Who made this?",
    a: "A Maine cleaning company owner who got tired of planning turnovers by text. It is one piece of the system that company runs on.",
  },
];

export default function TurnoverPage() {
  return (
    <div className="cp cp-inner">
      <div className="relative overflow-hidden">
        {/* `bookHref` because this page renders no Contact: without it the
            bar's call CTA points at an in-page #contact that does not exist
            here, which `/turnover has no dead-end booking CTA` catches. It
            is the same reason PanelHeader carried it before the conversion. */}
        <StageTopBar
          inFlow
          cta="book"
          bookHref="/?offer=call#contact"
          nav={siteNav}
          here="Turnover planner"
        />

        <main className="relative z-10">
        <section className="border-b border-[var(--cp-line)] py-14 md:py-20">
          <div className="mx-auto max-w-6xl px-6">
            <StackedHeading
              as="h1"
              lead="Your bookings,"
              trail="as a cleaning schedule."
            />
            <p className="mt-5 max-w-2xl text-[1rem] leading-relaxed text-muted">
              Paste the calendar your booking platform already publishes. You
              get one cleaning per checkout, the same-day turnarounds marked,
              and a calendar file you can hand to whoever does the work.
              It runs in the page, there is no account, and nothing is
              emailed unless you ask for it.
            </p>

            <div className="mt-10 max-w-3xl">
              <TurnoverPlanner />
            </div>

            {/*
              The point of the tool, said plainly. It is the Maine Cleaning
              workflow with the visitor's own data in it, so the link to the
              case study is the argument, not a footnote.
            */}
            <p className="mt-8 max-w-2xl text-sm leading-relaxed text-muted">
              {/*
                **This said "with 1,000+ customers", and that number lives
                nowhere.** `provingGround` is where the real figures are, it
                is verified against Jobber exports, and it holds 8 yrs, $1M+,
                4,900+ visits and 63% rebooked. Not this. An outcome number
                with no source is the first rule on this site broken on a
                page most people reach from a search result.

                Swapped for a figure that is in that list rather than deleted,
                because the sentence needs a sense of scale to make its point.
                If 1,000+ customers is true it belongs in `provingGround`
                first, and then this line can quote it.
              */}
              This is one piece of a system built for a cleaning company with
              4,900+ service visits behind it: bookings arrive, turnovers land
              on the crew schedule, nobody retypes anything.{" "}
              <Link
                href="/work/maine-cleaning-co"
                className="text-ink underline decoration-line underline-offset-4 transition-colors hover:decoration-signal"
              >
                See how that one works
              </Link>
              .
            </p>

            {/*
              **The brand plan's fifth section, now that it is true.** It
              said sync and cleaner alerts had to actually work before this
              could be sold. They do, in Turn Board at turn-board.app: stored
              calendars re-read automatically, email alerts to the cleaner,
              a live schedule link. Plans and prices come from `turnBoard`
              in lib/content.ts, which mirrors the app's own limits, and
              text alerts say "pending" until `textAlertsLive` is flipped,
              because the carrier approval is not in yet.
            */}
            <section aria-labelledby="tb-h" className="mt-14 max-w-3xl rounded-2xl border border-[var(--cp-line)] p-6 md:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">The hosted version</p>
              <h2 id="tb-h" className="display mt-2 text-2xl text-ink">{turnBoard.name}: the schedule keeps itself up to date</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted">
                Connect each rental&apos;s calendar once. {turnBoard.name} re-reads it on its own,
                puts every checkout on one schedule with same-day turns first, gives each
                cleaner a private link for their phone, and emails them when a new booking lands.
                {turnBoard.textAlertsLive
                  ? " Text alerts go to cleaners who opt in."
                  : " Text alerts are built and waiting on carrier approval for the number."}
              </p>
              <p className="mt-3 text-[15px] leading-relaxed text-muted">
                <span className="font-semibold text-ink">Cleaning for several hosts?</span>{" "}
                It works from that side too. Ask each client for their calendar link, file
                their rentals under their name, and see every client&apos;s turnovers on one
                schedule.
              </p>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {turnBoard.plans.map((p) => (
                  <div key={p.name} className="rounded-xl border border-[var(--cp-line)] p-5">
                    <p className="text-sm font-semibold text-ink">{p.name}</p>
                    <p className="mt-1 text-ink">
                      <span className="display text-3xl">{p.price}</span>{" "}
                      <span className="text-sm text-muted">{p.cadence}</span>
                    </p>
                    <ul className="mt-3 space-y-1.5 text-sm text-muted">
                      {p.points.map((pt) => {
                        const pending = !turnBoard.textAlertsLive && /text alert/i.test(pt);
                        return <li key={pt}>{pt}{pending ? " (once approved)" : ""}</li>;
                      })}
                    </ul>
                  </div>
                ))}
              </div>
              <a
                href={turnBoard.url}
                className="mt-6 inline-flex items-center rounded-full bg-[var(--cp-ink)] px-5 py-2.5 text-sm font-semibold text-[var(--cp-on-ink)] transition-opacity hover:opacity-90"
              >
                Start free on {turnBoard.name}
              </a>
            </section>

            {/*
              The four questions the brand plan asks for, answered from
              how the planner actually behaves rather than from how it is
              meant to one day.

              The plan's fifth section is the Turn Board block above. It
              was held back until sync and cleaner alerts really worked;
              they do now, in the hosted app, at $19 a month flat rather
              than the plan's $8 per property.
            */}
            <div className="mt-14 max-w-2xl">
              <h2 className="display text-xl text-ink">Questions</h2>
              <dl className="mt-5 divide-y divide-line border-y border-line">
                {FAQ.map((f) => (
                  <div key={f.q} className="py-4">
                    <dt className="text-[15px] font-semibold text-ink">{f.q}</dt>
                    <dd className="mt-1.5 text-sm leading-relaxed text-muted">{f.a}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>
        </main>
      </div>
      <Footer />
      <CommandPalette />
    </div>
  );
}
