import Link from "next/link";
import CommandPalette from "@/components/CommandPalette";
import StageMotion from "@/components/stage/StageMotion";
import StageTopBar from "@/components/stage/StageTopBar";
import V4ADoors from "@/components/v4a/V4ADoors";
import V4AProof from "@/components/v4a/V4AProof";
import { homeHero } from "@/lib/content";

/*
  Candidate A — one question, five doors, then proof.

  Three sections and nothing else. The live homepage is nine sections,
  11,375px and 1,663 words, and it asks the visitor's one question
  twice in two vocabularies four thousand pixels apart. This page asks
  it once, in `V4ADoors`, in plain language, and then shows three real
  screens.

  The hero is the design's own `.hero.slim` with the reef loop behind
  it, minus `homeHero.doors`: three buttons there plus five doors
  underneath would be the double-ask in miniature. The headline, the
  sub and the location line are read from `lib/content.ts`.

  `cta="book"` on the top bar because this page carries no form, so its
  button must not point at an in-page `#contact` that does not exist;
  `bookHref` sends it to the one that does.

  Noindex: it is a candidate, not a published page.
*/
export const metadata = {
  title: "Candidate A · one question, five doors",
  robots: { index: false, follow: false },
};

export default function V4APage() {
  return (
    <div className="stage">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <StageTopBar
        spy
        nav={[
          { href: "#doors", label: "Who it's for" },
          { href: "#work", label: "Work" },
          { href: "/tools", label: "Free tools" },
        ]}
        cta="book"
        bookHref="/?offer=call#contact"
      />
      <main id="main">
        <section className="hero slim" id="top">
          <div
            className="media"
            data-vid=""
            style={{ backgroundImage: "url('/ocean/video/shot-one-poster.webp')" }}
          >
            <video
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              poster="/ocean/video/shot-one-poster.webp"
              aria-hidden="true"
              tabIndex={-1}
            >
              <source src="/ocean/video/shot-one.webm" type="video/webm" />
              <source src="/ocean/video/shot-one.mp4" type="video/mp4" />
            </video>
            <div className="scrim scrim-h" />
            <div className="scrim scrim-v" />
          </div>
          <div className="wrap">
            <div className="hero-inner">
              <h1>{homeHero.headline}</h1>
              <p className="hero-sub">{homeHero.sub}</p>
              <p className="hero-meta">{homeHero.location}</p>
            </div>
          </div>
        </section>

        <V4ADoors />
        <V4AProof />
      </main>

      <footer>
        <div className="wrap foot">
          <Link href="/" className="mark">
            M<b>·</b>Studio
          </Link>
          <nav aria-label="Footer">
            <Link href="/tools">Free tools</Link>
            <Link href="/about">About</Link>
            <Link href="/?offer=call#contact">Start a project</Link>
          </nav>
          <span className="loc">{homeHero.location}</span>
        </div>
      </footer>

      <CommandPalette />
      <StageMotion />
    </div>
  );
}
