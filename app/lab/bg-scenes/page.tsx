"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import StageFooter from "@/components/stage/StageFooter";
import StageMotion from "@/components/stage/StageMotion";
import StageTopBar from "@/components/stage/StageTopBar";
import { homeBands, homeHero, services, work } from "@/lib/content";
import "./bg-scenes.css";

/*
  Candidate C — "Scenes".

  The claim: nothing here is a background. Meg's footage and her Adobe
  characters are each given a framed scene of their own, spaced down the
  scroll the way likeakinginc.com spaces its moments, and the header at
  the top is almost bare so that each one lands.

  Four rules this page keeps, each one a scar recorded in CLAUDE.md or in
  the brief:

  **The clips are shown at full strength.** No `filter`, no `opacity`, no
  scrim, nothing written over them. The bug being answered is
  `.home-amb video { filter: brightness(.46) saturate(.5); opacity: .4 }`,
  whose own comment admits the clip "read as a dark smudge rather than a
  shot". A picture that has to be dimmed to carry text is not a picture.

  **One thing moves at a time.** Each clip reconciles intersection, tab
  visibility and the motion preference in one function, for `Ambient`'s
  reason: an observer that can only stop a clip leaves it frozen while
  claiming to loop. The threshold is high (0.45) and the scenes are a
  screen apart, so two clips cannot both be playing.

  **Reduced motion gets the end state and no `<video>` at all.** The
  element is not rendered, because a paused or transparent video still
  costs the decode the visitor asked to avoid, and the poster is also the
  frame's background so the scene reads correctly before the clip loads,
  if it never loads, and under `reduce`. The preference is watched rather
  than read once.

  **A phone does not download art it never shows.** `display: none` does
  not stop a fetch (measured in this repo at 340KB of hero sprites on
  every phone visit), so the large character cut-outs are offered through
  `<picture>` only at `(min-width: 900px)` and a phone takes a 43-byte
  transparent GIF instead. The framed clips are NOT gated: they are
  content rather than decoration, so they stay on a phone and go
  full-width in a smaller frame.
*/

/* A transparent 1x1 GIF, inline, so taking it costs no request. This is
   what a phone loads in place of a character cut-out. */
const BLANK =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

/* The one width the cut-outs exist at, named once. A `<source>` that
   disagreed with the media query hiding them would either fetch for a
   hidden layer or leave a blank pixel on a screen showing the art. */
const SHELL = "(min-width: 900px)";

/** Watch the motion preference. A request a visitor can make mid-visit. */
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
 * A framed clip card: Meg's own capture, inside `--maxw`, rounded, on a
 * `--line` border, with its poster as the frame's background. Unfiltered
 * and uncovered.
 */
function SceneClip({
  src,
  poster,
  width,
  height,
}: {
  src: string;
  poster: string;
  width: number;
  height: number;
}) {
  const motion = useMotion();
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    const v = el?.querySelector("video");
    if (!el || !v) return;

    let onScreen = false;
    const reconcile = () => {
      if (onScreen && !document.hidden) {
        if (v.preload === "none") {
          v.preload = "auto";
          v.load();
        }
        void v.play().catch(() => {
          /* Autoplay refused: a policy, a data saver, or a codec this
             browser will not take. The poster is the whole fallback and
             it is a real frame of the clip. */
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
        /* High threshold on purpose: a clip starts when its scene owns
           the screen, not when a corner of it appears. This is what
           keeps two clips from ever playing together. */
        { threshold: 0.45 },
      );
      io.observe(el);
    } else {
      onScreen = true;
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
      className="sc-frame sc-frame--clip"
      /* The aspect ratio travels as a custom property rather than as
         `aspect-ratio` itself, so the phone rule below can give a
         full-bleed frame a taller crop without fighting an inline
         style it could never out-specify. */
      style={
        {
          backgroundImage: `url('${poster}')`,
          "--ar": `${width} / ${height}`,
        } as React.CSSProperties
      }
      aria-hidden="true"
    >
      {motion && (
        <video muted loop playsInline preload="none" poster={poster} tabIndex={-1}>
          <source src={src} type="video/mp4" />
        </video>
      )}
    </div>
  );
}

/**
 * A character cut-out, large, with space around it. Desktop only, decided
 * in the markup because that is where loading is decided.
 */
function SceneCast({
  src,
  width,
  height,
  className,
}: {
  src: string;
  width: number;
  height: number;
  className: string;
}) {
  const motion = useMotion();
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;

    let onScreen = false;
    const reconcile = () => {
      /* Removed rather than set to "", because an attribute selector
         matches a present attribute whatever its value. */
      if (onScreen && !document.hidden && motion) el.setAttribute("data-live", "");
      else el.removeAttribute("data-live");
    };

    let io: IntersectionObserver | undefined;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) onScreen = e.isIntersecting;
          reconcile();
        },
        { threshold: 0.3 },
      );
      io.observe(el);
    }
    document.addEventListener("visibilitychange", reconcile);
    reconcile();

    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", reconcile);
    };
  }, [motion]);

  return (
    <div ref={host} className={`sc-cast ${className}`} aria-hidden="true">
      <picture>
        <source media={SHELL} srcSet={src} type="image/webp" />
        <img src={BLANK} alt="" width={width} height={height} />
      </picture>
    </div>
  );
}

/** A still from Meg's art, framed exactly like a clip. A real picture. */
function SceneStill({
  src,
  width,
  height,
}: {
  src: string;
  width: number;
  height: number;
}) {
  return (
    <div className="sc-frame sc-frame--still" aria-hidden="true">
      <img src={src} alt="" width={width} height={height} />
    </div>
  );
}

const CARDS = work.filter((w) => w.title && w.blurb);

function WorkLine({ index }: { index: number }) {
  const item = CARDS[index % CARDS.length];
  return (
    <li className="sc-item">
      <p className="sc-item-tag">{item.tag}</p>
      <h3>{item.title}</h3>
      <p className="sc-item-blurb">{item.blurb}</p>
      {item.stack && <p className="sc-item-stack mono">{item.stack.join(" · ")}</p>}
    </li>
  );
}

export default function BgScenes() {
  return (
    <div className="stage home-scenes">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <StageTopBar here="Scenes" palette={false} />
      <StageMotion />

      <main id="main">
        {/* ── Header. Small, flat, no video and no sprite behind the type.
            The restraint is the point: it is what makes the scenes land. */}
        <section id="top" className="sc-head">
          <div className="wrap">
            <p className="eyebrow" data-reveal="">
              <span className="tick">●</span> {homeHero.eyebrow}
            </p>
            <h1 data-reveal="">{homeHero.headline}</h1>
            <p className="sc-sub" data-reveal="">
              {homeHero.sub}
            </p>
            <p className="sc-cta" data-reveal="">
              {homeHero.doors.map((d, i) => (
                <Link
                  key={d.href}
                  href={d.href}
                  className={`btn ${i === 0 ? "btn-solid" : "btn-ghost"}`}
                >
                  {d.label}
                </Link>
              ))}
            </p>
            <p className="sc-loc mono" data-reveal="">
              {homeHero.location}
            </p>
          </div>
        </section>

        {/* ── Scene 1: the reef clip, as a picture. Nothing over it. */}
        <section className="sc-scene">
          <div className="wrap">
            <div className="sc-stack" data-reveal="">
              <SceneClip
                src="/ocean/reef-band.mp4"
                poster="/ocean/reef-band-poster.webp"
                width={1600}
                height={760}
              />
              <div className="sc-note">
                <p className="eyebrow">{homeBands.work.eyebrow}</p>
                <h2>{homeBands.work.heading}</h2>
                <ul className="sc-items">
                  <WorkLine index={0} />
                  <WorkLine index={1} />
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ── Scene 2: a character, large, with room around him. */}
        <section className="sc-scene sc-scene--cast">
          <div className="wrap sc-split">
            <div className="sc-note" data-reveal="">
              <p className="eyebrow">{homeBands.services.eyebrow}</p>
              <h2>{homeBands.services.heading}</h2>
              <ul className="sc-items">
                {services.slice(0, 2).map((s) => (
                  <li key={s.id} className="sc-item">
                    <p className="sc-item-tag mono">{s.index}</p>
                    <h3>{s.title}</h3>
                    <p className="sc-item-blurb">{s.tagline}</p>
                    <p className="sc-item-stack mono">{s.kinds.join(" · ")}</p>
                  </li>
                ))}
              </ul>
            </div>
            <SceneCast
              src="/ocean/sprites/octopus.webp"
              width={1184}
              height={798}
              className="sc-cast--octo"
            />
          </div>
        </section>

        {/* ── Scene 3: a still from the art, framed the same way as a clip. */}
        <section className="sc-scene">
          <div className="wrap">
            <div className="sc-stack" data-reveal="">
              <SceneStill src="/ocean/reef-wide.webp" width={1920} height={1080} />
              <div className="sc-note">
                <p className="eyebrow">{homeBands.industries.eyebrow}</p>
                <h2>{homeBands.industries.heading}</h2>
                <ul className="sc-items">
                  <WorkLine index={2} />
                  <WorkLine index={3} />
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ── Scene 4: the moorings clip, the second framed picture. */}
        <section className="sc-scene">
          <div className="wrap">
            <div className="sc-stack" data-reveal="">
              <SceneClip
                src="/ocean/moorings-band.mp4"
                poster="/ocean/moorings-band-poster.webp"
                width={1600}
                height={760}
              />
              <div className="sc-note">
                <p className="eyebrow">{homeBands.connects.eyebrow}</p>
                <h2>{homeBands.connects.heading}</h2>
                <p className="sc-item-blurb">{homeBands.connects.note}</p>
                <ul className="sc-items">
                  <WorkLine index={4} />
                  <WorkLine index={5} />
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ── Scene 5: a second character, a different cut-out. */}
        <section className="sc-scene sc-scene--cast">
          <div className="wrap sc-split sc-split--flip">
            <SceneCast
              src="/ocean/creature-cutout.webp"
              width={1200}
              height={906}
              className="sc-cast--crew"
            />
            <div className="sc-note" data-reveal="">
              <p className="eyebrow">{homeBands.try.eyebrow}</p>
              <h2>{homeBands.lines.heading}</h2>
              <ul className="sc-items">
                <WorkLine index={6} />
                <WorkLine index={7} />
              </ul>
              <p className="sc-cta">
                <Link href={homeHero.browse.href} className="btn btn-solid">
                  {homeHero.browse.label}
                </Link>
                <Link href={homeBands.try.allHref} className="btn btn-ghost">
                  {homeBands.try.all}
                </Link>
              </p>
            </div>
          </div>
        </section>
      </main>

      <StageFooter />
    </div>
  );
}
