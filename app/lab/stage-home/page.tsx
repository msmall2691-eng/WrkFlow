/*
  **The November homepage, kept at a route after the AI Studio design
  replaced it at `/` on 2026-12-05.**

  It is here for one concrete reason rather than sentiment: `Scene`,
  `WorkGrid`, `SiteCheckBand` and `ProductLines` lost their only caller
  in that swap, and fourteen smoke tests guard how they behave. Those
  promises are about the components, not about which URL renders them:
  a clip that keeps decoding after it leaves the screen is a bug
  wherever it lives. Deleting the tests because the homepage changed
  would drop fourteen checks that nobody decided to stop keeping, and
  deleting the components is its own change with
  `seam-check-before-removal` applied to each.

  So the tests now point here, and this route is what keeps them
  meaningful. If the components are ever genuinely retired, this goes
  with them, in that change rather than in a redesign.

  It also gives Meg both homepages side by side on one deploy, which is
  how every design decision on this site has actually been made.
*/
import Link from "next/link";
import CommandPalette from "@/components/CommandPalette";
import Contact from "@/components/Contact";
import { SceneCast, SceneClip } from "@/components/home/Scene";
import ProductLines from "@/components/home/ProductLines";
import SiteCheckBand from "@/components/home/SiteCheckBand";
import WorkGrid from "@/components/home/WorkGrid";
import StageFooter from "@/components/stage/StageFooter";
import StageMotion from "@/components/stage/StageMotion";
import StageTopBar from "@/components/stage/StageTopBar";
import { homeBands, homeHero, siteCheck } from "@/lib/content";
import { siteCheckConfigured } from "@/lib/siteFindings";
import "../../home.css";

/*
  The homepage. The work is the navigation.

  **This replaced a 12.6-screen page, and the length was the symptom
  rather than the disease.** Measured at 1440x900, what was here before
  ran 11,375px, 1,663 words and 35 headings, and it asked the visitor's
  one question twice in two different vocabularies 4,000px apart: five
  audience headers at px 1139 to 4421, then the four `services`
  categories at px 5238 under "Most people arrive with one of these". A
  visitor who noticed had to work out that the two lists were the same
  question. Meg's verdicts across six rounds of editing it were "jumbled
  and chaotic and redundant", "going in circles or a maze", and finally
  "the wording is odd though like confusing lol the pages are long and
  not organized still ugh".

  **The method was the fault, and that is the part worth keeping.** Every
  one of those rounds asked her to judge a design from a description or a
  diff. What settled it was three complete homepages, built from
  `lib/content.ts` with her own captures, published at routes she could
  open on a phone and scroll. She picked one by looking, in one message.
  Build the thing before asking which thing.

  This is 2,766px, 375 words and three headings: the same budget the
  other two were held to, and the reason it reads as organised is the
  budget rather than the wording.

  **There is no abstract category band and no second audience list.** The
  one taxonomy on the page is the filter row inside the grid, and a
  visitor recognises their own situation by seeing a business like
  theirs. That is the whole bet: a picture answers "is this for someone
  like me" faster than a word does, so the nine real builds are both the
  proof and the navigation.

  **`CommandPalette` is mounted here deliberately.** `StageTopBar`
  renders its own ⌘K button whenever `palette` is left at its default,
  and the palette is mounted per page rather than in the layout. The
  candidate this page was promoted from did not mount it, so the bar
  advertised a shortcut that did nothing. A control that is drawn and
  does not work is worse than one that was never drawn.

  The sections that used to be here still exist as components under
  `components/home/` and `components/stage/` and now have no caller.
  Deleting them is its own change, with `seam-check-before-removal`
  applied to each, rather than something smuggled into a redesign.
*/

export default function Page() {
  return (
    <div className="stage home">
      <a className="skip" href="#main">
        Skip to content
      </a>
      {/* **No ambient layer any more, and that is the change.** One
          clip used to sit fixed behind the whole page at `opacity: .4`
          under `brightness(.46) saturate(.5)`; Meg's verdict on it was
          "you never use it the right way up there". Her footage is now
          framed scenes down the scroll instead, at full strength. The
          ink ground comes from `body:has(.stage)` in globals.css, which
          is why removing the layer does not leave the page blank. */}
      {/* **The homepage's bar is one big wordmark**, Meg's "instead of
          words in the header just have a big Linx Studio". The links
          move into the menu button beside it rather than disappearing;
          the inner pages keep the compact bar, which is what she chose
          when asked how far it should reach. */}
      <StageTopBar big />
      <main id="main">
        {/*
          **`id="top"` is load-bearing, not decoration.**
          `CommandPalette`'s first entry is "Home", which runs
          `go("top")` and so calls `scrollToId("top")`; with no element
          of that id it falls back to navigating to `/#top`, which
          matches nothing either. `StageHero` carried this id and the
          page that replaced it did not, so ⌘K's Home command did
          nothing for a visitor scrolled down the homepage.

          Worth noting next to the comment below about mounting the
          palette so its ⌘K button was not a dead control: mounting it
          and then dropping the anchor its first command targets is the
          same failure one step along. Codex caught it on #182.
        */}
        <section id="top" className="home-hero">
          {/* **The hero is bare now.** Four creatures moving behind the
              headline is what Meg meant by "too much is moving", and the
              candidate she chose answers it by spending them one at a
              time further down instead. `HeroSprites` keeps its file and
              loses its caller. */}
          <div className="wrap">
            {/* **The copy is `homeHero` now, not typed here.** This page
                hardcoded its own headline and second line while
                `lib/content.ts` held the hero's words for every other
                reader of them, which is exactly the drift that file
                exists to prevent: Meg quoted the live subheadline as a
                line to remove and it was in neither place she would have
                looked. */}
            <h1 data-reveal="">{homeHero.headline}</h1>
            <p className="home-sub" data-reveal="">
              {homeHero.sub}
            </p>
            {/* Two things to do, in the order a visitor is likely to want
                them: look first, talk second. Both land on this site. */}
            <p className="home-cta" data-reveal="">
              <Link href={homeHero.browse.href} className="btn btn-solid">
                {homeHero.browse.label}
              </Link>
              <a href="#contact" className="btn btn-ghost">
                {homeHero.primary}
              </a>
              {/* The planner, third and deliberately on the hero. It is
                  the tool Meg points at first, and it lived two clicks
                  in among nine others. */}
              <Link href={homeHero.planner.href} className="btn btn-ghost">
                {homeHero.planner.label}
                <span className="btn-note">{homeHero.planner.note}</span>
              </Link>
            </p>
          </div>
        </section>

        {/* **Scene one: the reef clip, framed.** The first thing below
            the hero is a picture rather than a paragraph, which is the
            shape Meg chose: her own capture, at full strength, with
            nothing written over it. It plays only while this scene owns
            the screen. */}
        <section className="sc-scene">
          <div className="wrap">
            <SceneClip
              src="/ocean/reef-band.mp4"
              poster="/ocean/reef-band-poster.webp"
              width={1600}
              height={760}
            />
          </div>
        </section>

        {/*
          **The site check, and the reason it sits here rather than in the
          hero or at /tools.**

          The flow a visitor is walked through is: what does my own site
          score, what would be fixed first, what does that work involve.
          That lands between the hero and the lines band without
          displacing either, and the band below carries straight on into
          the rest of what gets built.

          Putting it *above* the hero was the other option and is worse:
          the hero is the page's one approved statement of what this is,
          and a form above it asks a stranger to type their address
          before they have been told whose site they are on.

          **Rendered only when a key is configured.** `siteCheckConfigured`
          is read here, on the server, because an input that answers
          "rate limited" to everybody is worse than no input, and that is
          exactly what /tools served until this shipped. With no key the
          page is the page it was.
        */}
        {siteCheckConfigured() && (
          <section id="check" className="home-check-band">
            <div className="wrap">
              <p className="sc-eyebrow" data-reveal="">{siteCheck.eyebrow}</p>
              <h2 className="home-h2" data-reveal="">
                {siteCheck.heading}
              </h2>
              <p className="sc-intro" data-reveal="">{siteCheck.intro}</p>
              <SiteCheckBand />
            </div>
          </section>
        )}

        {/* The four product lines. Names, blurbs and counts all read from
            `lib/catalog.ts`; see components/home/ProductLines.tsx. */}
        <section id="lines" className="home-lines-band">
          {/* **The cut-out lives with a section rather than between two.**
              It had a full-height band of its own, and a creature alone
              in 600px of black with nothing to anchor it is a decorative
              interstitial, which is what Meg called cheesy. Centring it
              was the first version of that mistake and pushing it right
              was the second: both kept the band. It is atmosphere for
              the lines band now, off the top-right corner, behind the
              cards, and it is still not loaded at all below 900px. */}
          <SceneCast
            src="/ocean/sprites/octopus.webp"
            width={900}
            height={900}
            className="sc-cast--octo"
          />
          <div className="wrap">
            <h2 className="home-h2" data-reveal="">
              {homeBands.lines.heading}
            </h2>
            <ProductLines />
          </div>
        </section>

        {/* **There is no third scene either, and the reason is taste
            rather than a bug.** A full width painted reef sat here,
            framed like a clip, between "what gets built" and the work.
            Meg's verdict on the page was "cheesy", and this was the
            clearest instance: a decorative banner between two business
            sections, doing no job on a page a contractor is reading to
            decide something. The clips survive that test because they
            read as film and they are her own capture; a painted scene
            used as a divider reads as a screensaver. `SceneStill` keeps
            its file for the next thing that genuinely needs a framed
            picture. */}
        <section id="work" className="home-work">
          <div className="wrap">
            {/* **This read "Real screens, real businesses." and that was
                the one thing a cold reader stumbled on.** Sitting directly
                above the filter row, it announces a claim about the
                pictures, so the chips underneath it read as more
                categories to be read rather than as a control to be
                pressed. The heading's job here is to say what to do with
                the row below it, since that row is the page's only
                interaction. */}
            <h2 className="home-h2" data-reveal="">
              {homeBands.work.gridHeading}
            </h2>
          </div>
          <WorkGrid />
        </section>

        {/* **There is no fourth scene, and there was nearly a duplicate
            one.** `Contact variant="stage"` already ends the page on
            `moorings-band.mp4`, which its own comment calls "the design's
            second clip, and the only other motion on the page". A scene
            carrying the same file landed directly above it: two copies of
            one clip, adjacent, both playing. Measured rather than
            noticed, by counting playing videos while scrolling, which is
            also what turned up that the page has a third `<video>` at
            all. The closing beat the candidate wanted was already here. */}
        <Contact variant="stage" />
      </main>
      <StageFooter />
      <StageMotion />
      <CommandPalette />
    </div>
  );
}
