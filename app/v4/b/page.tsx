import Contact from "@/components/Contact";
import StageFooter from "@/components/stage/StageFooter";
import StageMotion from "@/components/stage/StageMotion";
import StageTopBar from "@/components/stage/StageTopBar";
import Ambient from "@/components/v4b/Ambient";
import WorkGrid from "@/components/v4b/WorkGrid";
import "./v4b.css";

export const metadata = { robots: { index: false, follow: false } };

/*
  Candidate B. The work is the navigation.

  Two lines of hero, then the grid. No abstract category band above it and
  no second audience list below it: the one taxonomy on the page is the
  filter row inside the grid, and a visitor recognises their own situation
  by seeing a business like theirs.

  Budget held deliberately: under five screens, under 500 words, three
  headings. What is not here, and why, is in the report rather than in the
  page.
*/

const NAV = [
  { href: "#work", label: "The work" },
  { href: "/tools", label: "Free tools" },
] as const;

export default function Page() {
  return (
    <div className="stage v4b">
      <a className="skip" href="#main">
        Skip to content
      </a>
      {/* One ambient layer for the whole page, behind everything, from
          Meg's own footage. See components/v4b/Ambient.tsx. */}
      <Ambient />
      <StageTopBar nav={NAV} spy />
      <main id="main">
        <section className="v4b-hero">
          <div className="wrap">
            <h1 data-reveal="">
              Websites, web apps and custom tools for small businesses.
            </h1>
            <p className="v4b-sub" data-reveal="">
              {/* "Find a business like yours." belongs to the heading over
                  the filter row, where it tells the reader what to do with
                  the control underneath it. Saying it here too put the same
                  sentence on screen twice, 130px apart, which is the exact
                  redundancy this rebuild exists to remove. */}
              Nine of them, every one a business somebody runs on.
            </p>
          </div>
        </section>

        <section id="work" className="v4b-work">
          <div className="wrap">
            {/* **This read "Real screens, real businesses." and that was
                the one thing a cold reader stumbled on.** Sitting directly
                above the filter row, it announces a claim about the
                pictures, so the chips underneath it read as more
                categories to be read rather than as a control to be
                pressed. The heading's job here is to say what to do with
                the row below it, since that row is the page's only
                interaction. */}
            <h2 className="v4b-h2" data-reveal="">
              Find a business like yours.
            </h2>
          </div>
          <WorkGrid />
        </section>

        <Contact variant="stage" />
      </main>
      <StageFooter />
      <StageMotion />
    </div>
  );
}
