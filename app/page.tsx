import StageTopBar from "@/components/stage/StageTopBar";
import StageHero from "@/components/stage/StageHero";
import StageChooser from "@/components/stage/StageChooser";
import StageDoors from "@/components/stage/StageDoors";
import StageServices from "@/components/stage/StageServices";
import StageTry from "@/components/stage/StageTry";
import StageConnects from "@/components/stage/StageConnects";
import StageWork from "@/components/stage/StageWork";
import StageApproach from "@/components/stage/StageApproach";
import StageFooter from "@/components/stage/StageFooter";
import StageMotion from "@/components/stage/StageMotion";
import Contact from "@/components/Contact";
import CommandPalette from "@/components/CommandPalette";

/*
  Homepage — "Cinematic" (Meg, Nov 25 2026), rearranged Nov 28 2026
  around the thing she asked for next.

  **Her brief, in her own words:** "would love big headers immediately
  for like Service industries, Admin tools & CRMs, Websites & lead gen,
  Short Term Rental Hosts / Property Managers, Custom ... and have that
  be something that draws the customer in and so they know where they
  belong and where to go", then "clean defined demos or whatever that
  they can see them how they work and how it could benefit them and how
  they obtain it", and "more light sections and more of clean feel".

  **What changed is the spine of the page, not its design.** It opened
  with a full-height hero and then sold four *things*; it now opens with
  a slim hero and sells to five *people*, each with a block that answers
  what it is, what it does for them, and how they get it. Everything is
  still the `.stage` system in `app/globals.css` and still resolves to
  `lib/content.ts`, `lib/audiences.ts` and `lib/integrations.ts`.

    StageHero      `slim`. The reef clip, the headline, three doors.
                   Shortened so the first audience header is on screen
                   at 1440x900, which is the whole argument of the
                   rearrangement. `id="top"`
    StageChooser   id="who" — the five headers in one sweep, each a
                   link down to its own block
    StageDoors     five blocks, light and dark alternating: the
                   capture, the three gains, and the three steps to
                   getting it
    StageServices  id="services" — the four things for sale, from
                   `services[]`, unchanged. The doors say who; this
                   says what gets built, and it stays the one place
                   those four are named
    StageTry       id="try" — the free tools, the planner and the
                   three demos
    StageWork      id="work" — one project opened up, three beside it
    StageConnects  id="connects" — the tools a business already pays
                   for, each running in a named project
    StageApproach  the breath: the statement and one of her pieces
    Contact        id="contact" — the real form, nonce and offer
                   prefill intact
    StageFooter

  **`StageIndustries` came off this page**, and the seam was checked
  before it went: nothing links to `#industries`, no test names it, the
  spy in `StageTopBar` follows `homeNav` (`#services`, `#work`) only,
  and `homeBands.industries` is left in `lib/content.ts` rather than
  deleted inside a layout change. It went because its five sectors are
  the five doors told a second time, 500px apart, in a second idiom —
  the "page telling one story twice" failure written up in the linx
  guide, arriving here. The component is not deleted.

  **Three things are deliberately still here**, as before: the command
  palette mounted outside the stage, the real contact form, and every
  string resolving to data rather than being typed into a layout.
*/
export default function Home() {
  return (
    <div className="stage">
      <a className="skip" href="#main">
        Skip to content
      </a>

      <StageTopBar spy />

      <main id="main">
        <StageHero />
        <StageChooser />
        <StageDoors />
        <StageServices />
        <StageTry />
        <StageWork />
        <StageConnects />
        <StageApproach />
        <Contact variant="stage" />
      </main>

      <StageFooter />

      {/* ⌘K, outside the stage: a fixed overlay belongs at the end of the
          page, and keeping it out of `.stage` keeps the design's element
          styles off a component drawn in the site's own palette. */}
      <CommandPalette />

      {/*
        One controller for the whole page's motion: the reveals, the two
        clips and the CSS loops, which now include the stills behind the
        door blocks.
      */}
      <StageMotion />
    </div>
  );
}
