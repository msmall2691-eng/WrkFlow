import Link from "next/link";
import StageFooter from "@/components/stage/StageFooter";
import StageMotion from "@/components/stage/StageMotion";
import StageTopBar from "@/components/stage/StageTopBar";
import { ladder } from "@/lib/content";
import "./own-it.css";

/*
  **The argument, written down for the first time.**

  Ownership is already on this site in three places and it is a feature in
  all three: a stat tile reading "100% you own the code", a process line
  reading "You own it. No lock-in.", and one bullet inside one catalog
  item. A visitor reads those as a contract term. None of them says why it
  matters, what the alternative costs, or who this is for.

  Meg's own words for what the site is actually for, Dec 4 2026: people
  should be able to customize the software they run on, should not be
  paying hundreds a month to rent basic things, should own what they have
  and be able to change it whenever they want, and the reason the studio
  exists is that plenty of them do not know how to do that alone.

  Asked which business that is, she chose **"you build it, with help"**
  over "built for you, owned by you". That is the larger of the two and it
  was picked knowingly. This page is the smallest honest version of it: it
  does not invent a product, it re-reads the `ladder` that already exists.

  **Nothing here is a new claim.** Every rung, title, price and sentence is
  read from `lib/content.ts`. The one thing authored on this page is the
  argument connecting them, and it is written in the second person with no
  "I" and no "we", which is the voice rule Meg kept when asked.

  **No figure is put on what a subscription costs anybody**, which is the
  obvious thing a page like this would reach for and the thing it may not
  do. "Hundreds of dollars a month" is Meg's sentence about businesses she
  knows; it is not a measurement this site can stand behind, and a number
  invented to make an argument land is the first rule on this project
  broken in the place it would be least noticed.

  **And the page deliberately does not promise there are no subscriptions
  here**, because there are two: `M Linx Quote` at $150 setup + $15/mo and
  `M Linx Flows` at from $150 setup + $19/mo. Writing "no monthly fees"
  above a catalog that charges monthly fees would be a lie one scroll
  apart. What the recurring charge actually pays for is a question only
  Meg can answer, so it is a TODO rather than a sentence written for her.
*/

const RUNGS = [
  {
    key: "try" as const,
    label: "Try it",
    claim: "Use the working thing, for nothing, before anybody talks to you.",
  },
  {
    key: "buy" as const,
    label: "Take it",
    claim: "Pick up something already built and put it to work this week.",
  },
  {
    key: "build" as const,
    label: "Make it yours",
    claim: "Shape it to how the business actually runs, and keep it.",
  },
];

export default function Page() {
  return (
    <div className="stage cp-inner own">
      <a className="skip" href="#main">
        Skip to content
      </a>
      {/* **Mounted because `data-reveal` is inert without it.**
          `app/globals.css` sets `html[data-js] [data-reveal]:not(
          [data-revealed]) { opacity: 0 }`, so the attribute alone
          hides an element permanently. The first draft of this page
          carried nine of them and no observer, and rendered as an
          empty near-black page with one dashed box on it, while
          `getComputedStyle` reported every margin and font size
          correctly and the DOM query counted every item. Caught by
          looking at the screenshot, which is the rule. */}
      <StageMotion />
      <StageTopBar here="Own it" />
      <main id="main">
        <section className="own-hero">
          <div className="wrap">
            <p className="own-eyebrow" data-reveal="">
              The idea behind all of it
            </p>
            <h1 className="own-h1" data-reveal="">
              The software your business runs on should be yours to change.
            </h1>
            <p className="own-lede" data-reveal="">
              Not rented. Not locked behind somebody else{"’"}s roadmap. Not something you
              have to ask permission to edit. Most of what a small business pays for every
              month is a box it has to work the way around, and the work{"’"}s already been
              done. It just belongs to someone else.
            </p>
          </div>
        </section>

        <section className="own-band">
          <div className="wrap">
            <h2 className="own-h2" data-reveal="">
              Three ways in, and the last one is the point.
            </h2>
            <p className="own-sub" data-reveal="">
              Start by using something. Take it if it fits. Change it when it stops
              fitting, because by then it is yours.
            </p>

            <ol className="own-rungs">
              {RUNGS.map((r, i) => {
                const items = ladder.filter((l) => l.rung === r.key);
                return (
                  <li key={r.key} className="own-rung" data-reveal="">
                    <p className="own-num mono">{String(i + 1).padStart(2, "0")}</p>
                    <div className="own-rungbody">
                      <h3 className="own-h3">{r.label}</h3>
                      <p className="own-claim">{r.claim}</p>
                      {/* The count is computed from `ladder`, never typed.
                          A number on a page is a claim about evidence, and
                          `e2e/smoke.spec.ts` already asserts the homepage's
                          counts against this same source for that reason. */}
                      <p className="own-count mono">
                        {items.length} {items.length === 1 ? "thing" : "things"} on the site
                        right now
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        <section className="own-band own-band--free">
          <div className="wrap">
            <h2 className="own-h2" data-reveal="">
              Everything here that costs nothing.
            </h2>
            <p className="own-sub" data-reveal="">
              These are not samples of work somebody else will do for you. They run, they
              are on this site, and they are the first rung of the same ladder.
            </p>
            <ul className="own-free">
              {ladder
                .filter((l) => l.price === "Free" && l.title && l.href)
                .map((l) => (
                  <li key={l.title} className="own-freeitem" data-reveal="">
                    <Link href={l.href!} className="own-freelink">
                      <span className="own-freetitle">{l.title}</span>
                      <span className="own-freebody">{l.body}</span>
                      <span className="own-freego mono">Open it &rarr;</span>
                    </Link>
                  </li>
                ))}
            </ul>
          </div>
        </section>

        <section className="own-band own-band--todo">
          <div className="wrap">
            {/* Visible on purpose, and only on this preview route. The
                argument above cannot ship next to a catalog charging
                monthly without this being answered, and answering it here
                would be putting a sentence in Meg's mouth about her own
                pricing. */}
            <p className="own-todo mono">
              TODO(Meg): M Linx Quote is $150 setup + $15/mo and M Linx Flows is from $150
              setup + $19/mo. This page argues against renting software. Either those
              become one-time, or this page says what the monthly actually pays for and
              why it is different. Not written here, because it is your call and your
              number.
            </p>
          </div>
        </section>
      </main>
      <StageFooter />
    </div>
  );
}
