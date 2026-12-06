"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import StageFooter from "@/components/stage/StageFooter";
import StageTopBar from "@/components/stage/StageTopBar";
import { homeBands, homeHero, work } from "@/lib/content";
import "./bg-band.css";

/*
  Candidate B — "Title band".

  The claim: text over video is always a compromise, so neither one has
  to make it. The footage gets a letterboxed band of its own, at full
  strength, with no words on it at all; the headline gets clean
  near-black under it. The band is a title card rather than a backdrop,
  which is the one arrangement where the clip can be shown honestly: no
  brightness filter, no desaturation, no scrim, nothing below about 0.9
  opacity. If a scrim ever appears here, this candidate has been
  abandoned and rebuilt as the bug it was written against
  (`app/home.css`: `brightness(0.46) saturate(0.5); opacity: 0.4`).

  Two clips bookend the scroll, reef at the top and moorings deep in the
  page, in the same letterbox idiom, and the Adobe cast carries the
  middle one creature at a time rather than four at once in the hero.

  Nothing here touches the live homepage: own route, own stylesheet, every
  selector prefixed `bb-`, worn under `.stage home-band` so the design's
  tokens are inherited without `.home`'s hero rules.
*/

/* A transparent 1x1 GIF, inline so that taking it costs no request. This
   is what a phone loads in place of a cut-out. The pattern, and the
   reason for it, is `components/home/HeroSprites.tsx`: `display: none`
   does not stop a fetch, because the browser decides what to load from
   the markup long before it knows what the stylesheet will hide. */
const BLANK =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

/* The width the stylesheet stops drawing the scene art at. One number,
   named once, so the `<source>` and the media query cannot disagree. */
const SHELL = "(min-width: 900px)";

function Cutout({
  src,
  width,
  height,
}: {
  src: string;
  width: number;
  height: number;
}) {
  return (
    <picture>
      <source media={SHELL} srcSet={src} type="image/webp" />
      <img src={BLANK} alt="" className="bb-cut" width={width} height={height} />
    </picture>
  );
}

/**
 * Watches `prefers-reduced-motion` rather than reading it once, because it
 * is a request a visitor can make mid-visit. Copied from `Ambient.tsx`
 * for that reason.
 */
function useMotion() {
  const [motion, setMotion] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setMotion(!mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return motion;
}

/**
 * One letterboxed band of Meg's own footage, full viewport width, hard
 * edges, no text.
 *
 * **Under `reduce` the `<video>` is not rendered at all**, rather than
 * paused or hidden: a paused video still costs the decode the visitor
 * asked to avoid. The poster is the wrapper's own background in every
 * state, so the band reads correctly before the clip loads, if it never
 * loads, and under `reduce`.
 *
 * **Poster first, clip after.** `preload="none"` and no `autoPlay`; the
 * fetch and the play start on mount, after paint, and stop when the band
 * is off screen or the tab is hidden. Off screen and hidden tab are
 * reconciled in one function for `Ambient`'s reason: an observer that can
 * only stop a clip leaves it frozen while claiming to loop.
 */
function Band({
  src,
  poster,
  label,
  className,
}: {
  src: string;
  poster: string;
  label: string;
  className?: string;
}) {
  const motion = useMotion();
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    const v = el?.querySelector("video");
    if (!el || !v) return;

    let onScreen = true;
    const reconcile = () => {
      if (onScreen && !document.hidden) {
        if (v.preload === "none") {
          v.preload = "auto";
          v.load();
        }
        void v.play().catch(() => {
          /* Autoplay refused by policy, a data saver, or a codec. The
             poster is the whole fallback and it is a real frame. */
        });
      } else {
        v.pause();
      }
    };

    let io: IntersectionObserver | undefined;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) onScreen = e.isIntersecting;
          reconcile();
        },
        { threshold: 0 },
      );
      io.observe(el);
    }
    document.addEventListener("visibilitychange", reconcile);
    reconcile();

    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", reconcile);
      v.pause();
    };
  }, [motion]);

  return (
    <div
      ref={host}
      className={`bb-band${className ? ` ${className}` : ""}`}
      aria-label={label}
      role="img"
      style={{ backgroundImage: `url('${poster}')` }}
    >
      {motion && (
        <video muted loop playsInline preload="none" poster={poster} tabIndex={-1}>
          <source src={src} type="video/mp4" />
        </video>
      )}
    </div>
  );
}

/* The scroll's three scenes, each one real work item beside one creature.
   The copy is `work`, never typed here, and the creature is decoration:
   `aria-hidden` on the frame, empty `alt`, no link, no caption. */
const SCENES = [
  { id: "maine-cleaning", art: "/ocean/sprites/octopus.webp", w: 1184, h: 798 },
  { id: "instant-estimate", art: "/ocean/sprites/jelly-big.webp", w: 540, h: 702 },
  { id: "brightbase", art: "/ocean/creature-cutout.webp", w: 1200, h: 911 },
  { id: "remote-admin", art: "/ocean/sprites/fan-coral.webp", w: 620, h: 1007 },
] as const;

export default function BgBand() {
  return (
    <div className="stage home-band">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <StageTopBar />
      <main id="main">
        {/* The title card. Directly under the bar, full width, hard
            edges, and deliberately nothing to read on it. */}
        <Band
          src="/ocean/reef-band.mp4"
          poster="/ocean/reef-band-poster.webp"
          label="Reef footage"
          className="bb-band--top"
        />

        {/* The words, on flat ink, with nothing behind them. */}
        <section id="top" className="bb-head">
          <div className="wrap">
            <h1>{homeHero.headline}</h1>
            <p className="bb-sub">{homeHero.sub}</p>
            <p className="bb-cta">
              <Link href={homeHero.browse.href} className="btn btn-solid">
                {homeHero.browse.label}
              </Link>
              <a href="#contact" className="btn btn-ghost">
                {homeHero.primary}
              </a>
              <Link href={homeHero.planner.href} className="btn btn-ghost">
                {homeHero.planner.label}
                <span className="bb-note">{homeHero.planner.note}</span>
              </Link>
            </p>
            <p className="bb-loc mono">{homeHero.location}</p>
          </div>
        </section>

        <section id="work" className="bb-scenes">
          <div className="wrap">
            <p className="eyebrow">{homeBands.work.eyebrow}</p>
            <h2 className="bb-h2">{homeBands.work.heading}</h2>
          </div>

          {SCENES.slice(0, 2).map((scene, i) => (
            <Scene key={scene.id} scene={scene} flip={i % 2 === 1} />
          ))}
        </section>

        {/* The second clip, deep in the page, same idiom as the first, so
            the two bookend the scroll. */}
        <Band
          src="/ocean/moorings-band.mp4"
          poster="/ocean/moorings-band-poster.webp"
          label="Moorings footage"
          className="bb-band--mid"
        />

        <section id="more" className="bb-scenes">
          <div className="wrap">
            <p className="eyebrow">{homeBands.services.eyebrow}</p>
            <h2 className="bb-h2">{homeBands.services.heading}</h2>
          </div>
          {SCENES.slice(2).map((scene, i) => (
            <Scene key={scene.id} scene={scene} flip={i % 2 === 0} />
          ))}
          <div className="wrap">
            <p className="bb-all">
              <Link href={homeBands.work.allHref} className="btn btn-ghost">
                {homeBands.work.all}
              </Link>
            </p>
          </div>
        </section>
      </main>
      <StageFooter />
    </div>
  );
}

function Scene({
  scene,
  flip,
}: {
  scene: (typeof SCENES)[number];
  flip: boolean;
}) {
  const item = work.find((w) => w.id === scene.id);
  if (!item) return null;
  return (
    <div className={`wrap bb-scene${flip ? " bb-scene--flip" : ""}`}>
      <div className="bb-scene-art" aria-hidden="true">
        <Cutout src={scene.art} width={scene.w} height={scene.h} />
      </div>
      <div className="bb-scene-copy">
        <p className="eyebrow">{item.tag}</p>
        <h3 className="bb-h3">{item.title}</h3>
        <p className="bb-blurb">{item.blurb}</p>
        {item.stack ? (
          <ul className="bb-chips">
            {item.stack.map((s) => (
              <li key={s} className="mono">
                {s}
              </li>
            ))}
          </ul>
        ) : null}
        {item.caseStudy ? (
          <p className="bb-more">
            <Link href={`/work/${item.caseStudy}`}>
              {homeBands.work.caseStudy} <span aria-hidden="true">-&gt;</span>
            </Link>
          </p>
        ) : item.page ? (
          <p className="bb-more">
            <Link href={item.page}>
              {item.title} <span aria-hidden="true">-&gt;</span>
            </Link>
          </p>
        ) : null}
      </div>
    </div>
  );
}
