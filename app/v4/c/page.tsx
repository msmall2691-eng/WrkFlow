import Contact from "@/components/Contact";
import StageFooter from "@/components/stage/StageFooter";
import StageMotion from "@/components/stage/StageMotion";
import StageTopBar from "@/components/stage/StageTopBar";
import OutcomeRow from "@/components/v4c/OutcomeRow";
import { homeHero, services, type ServiceCategory } from "@/lib/content";

import "./v4c.css";

export const metadata = { robots: { index: false, follow: false } };

/*
  Candidate C. Organised by what somebody arrived wanting fixed.

  Four complaints, in the words a person uses about their own week, and
  under each one a real screen of the thing that answers it. One
  taxonomy, asked once: the four headings. There is no category band
  above them and no audience list below them, which is the double-ask
  that made the current homepage confusing.

  The words in the body are not written here: `pain`, the example's name
  and what it is are read from `lib/content.ts`. Only the four headings
  are new copy, because `services[].title` is written in the language of
  what gets built ("Turning visitors into booked work") and this page is
  written in the language of what is wrong.
*/

/*
  **Which picture goes with which complaint, and what was done about the
  details in them.** Three of the four are crops rather than the shipped
  screenshot, each cropped for one specific reason:

  * `c-websites.webp` — `/shots/remote-admin.webp` with the top utility
    bar cut off. That bar carries a **real client's phone number**, which
    may not be legible anywhere on this page.
  * `c-leads.webp` — `/shots/instant-estimate.webp` cropped to the
    calculator panel. The full capture shows a phone number, an email
    address and a "Prefer to talk?" block.
  * `c-software.webp` — `/shots/brightbase/home-dark.webp` cropped to the
    left of the money tiles, because no dollar amount may render on this
    page.
  * The schedule is `/shots/brightbase/schedule.webp` uncropped: invented
    names, no address, no amount.

  `/shots/brightbase/property.webp` is deliberately not used at all: it
  carries a real street address that no crop makes safe.
*/
const SHOTS: Record<ServiceCategory, { src: string; alt: string }> = {
  websites: {
    src: "/shots/v4c/c-websites.webp",
    alt: "The Remote Admin website, open on its home page.",
  },
  leads: {
    src: "/shots/v4c/c-leads.webp",
    alt: "The Instant Estimate calculator, asking what kind of property the job is.",
  },
  software: {
    src: "/shots/v4c/c-software.webp",
    alt: "The BrightBase dashboard, showing the day's jobs and what still needs a crew.",
  },
  integrations: {
    src: "/shots/brightbase/schedule.webp",
    alt: "A day's cleaning schedule, filled in from the rental calendar.",
  },
};

/*
  The four headings. Meg's own list was "Service industries, Admin tools
  & CRMs, Websites & lead gen, Short Term Rental Hosts / Property
  Managers, Custom", with "you can come up with better ones" after it.
  Nobody wakes up needing an admin tool, so each of these is the sentence
  somebody would say out loud instead.
*/
const SAID: Record<ServiceCategory, string> = {
  websites: "Your website doesn't bring work in.",
  leads: "People ask what it costs, then go quiet.",
  software: "The business runs on a spreadsheet and somebody's memory.",
  integrations: "The same job gets typed in twice.",
};

const NAV = [{ href: "/tools", label: "Free tools" }] as const;

export default function Page() {
  return (
    <div className="stage v4c">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <StageTopBar nav={NAV} />
      <main id="main">
        <section className="v4c-hero">
          <div className="wrap">
            <h1 data-reveal="">{homeHero.headline}</h1>
            <p className="v4c-sub" data-reveal="">
              Four things people arrive wanting fixed. Start at the one that
              sounds like this week.
            </p>
          </div>
        </section>

        {services.map((s, i) => (
          <OutcomeRow
            key={s.id}
            heading={SAID[s.id]}
            pain={s.pain}
            name={s.example.client}
            built={s.example.built}
            shot={SHOTS[s.id].src}
            alt={SHOTS[s.id].alt}
            flip={i % 2 === 1}
          />
        ))}

        <Contact variant="stage" />
      </main>
      <StageFooter />
      <StageMotion />
    </div>
  );
}
