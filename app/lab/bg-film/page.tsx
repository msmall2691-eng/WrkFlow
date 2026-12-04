"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import StageFooter from "@/components/stage/StageFooter";
import StageTopBar from "@/components/stage/StageTopBar";
import "./bg-film.css";
import { homeHero, homeBands, work, services } from "@/lib/content";

/*
  Candidate A, "Film": the clip is the hero, at full strength.

  The homepage currently renders Meg's footage at
  `brightness(.46) saturate(.5) opacity(.4)` behind the whole page, and
  the CSS comment beside it admits it "read as a dark smudge rather than
  a shot". This page is the opposite bet: one clip, undimmed, filling the
  top of the screen as a real picture, with the words earning their
  contrast from a bottom-up scrim over the footage rather than from
  crushing the frame.

  Three rules this page keeps on purpose:

  **No creature sprites in the hero.** That crowding is what Meg called
  "too much is moving". The characters appear below, one per section, as
  single quiet moments beside real content.

  **A `<video>` is removed under `prefers-reduced-motion: reduce`, not
  paused** — a paused or transparent video still costs the decode the
  visitor asked to avoid. The poster is the wrapper's background, so the
  band reads correctly before the clip loads, if it never loads, and
  under `reduce`. The preference is watched, not read once: it is a
  request a visitor can make mid-visit. (`Ambient.tsx`'s pattern.)

  **A phone does not download art it never shows.** `display: none` does
  not stop a fetch, which is recorded in `HeroSprites.tsx` after 340 KB
  of invisible sprites were measured on every phone visit. Every
  decorative creature here is offered through `<picture>` only at
  `(min-width: 900px)` with a transparent 1x1 GIF fallback, and the
  second clip is gated on a width check so its bytes are never asked for
  on a phone. The hero clip stays on a phone, because it is the hero.
*/

/* A transparent 1x1 GIF, inline so taking it costs no request. */
const BLANK =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

const SHELL = "(min-width: 900px)";

/** True only when the visitor has not asked for reduced motion. */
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

/** True only at `shell` and above. Used to keep a clip's bytes off a phone. */
function useShell() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(SHELL);
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return wide;
}

/**
 * One decorative creature from Meg's own art, offered to wide screens only.
 * The markup is where loading is decided, so the choice is made here rather
 * than in a media query that merely hides it.
 */
function Creature({
  src,
  className,
  width,
  height,
}: {
  src: string;
  className: string;
  width: number;
  height: number;
}) {
  return (
    <picture>
      <source media={SHELL} srcSet={src} type="image/webp" />
      <img src={BLANK} alt="" className={className} width={width} height={height} aria-hidden="true" />
    </picture>
  );
}

/**
 * A clip that plays only while it can be seen, on a visible tab, for a
 * visitor who wants motion. Off screen and hidden tab are reconciled in one
 * function: an observer that can only stop a clip leaves it frozen while
 * claiming to loop.
 */
function Clip({
  src,
  poster,
  className,
}: {
  src: string;
  poster: string;
  className: string;
}) {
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
  }, []);

  return (
    <div ref={host} className={className} style={{ backgroundImage: `url('${poster}')` }}>
      <video muted loop playsInline preload="none" poster={poster} tabIndex={-1}>
        <source src={src} type="video/mp4" />
      </video>
    </div>
  );
}

export default function BgFilm() {
  const motion = useMotion();
  const wide = useShell();

  /* The reveal state is this page's own, so it does not depend on the
     homepage controller being mounted. Setting `data-reveal-ready` is what
     the four-second watchdog in `app/layout.tsx` waits for: without it
     `data-js` is pulled and every reveal opens at once. */
  const page = useRef<HTMLElement>(null);
  useEffect(() => {
    const root = page.current;
    if (!root) return;
    document.documentElement.setAttribute("data-reveal-ready", "");

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pending = () =>
      Array.from(root.querySelectorAll("[data-reveal]:not([data-revealed])"));
    const show = (el: Element) => el.setAttribute("data-revealed", "");

    if (mq.matches || !("IntersectionObserver" in window)) {
      pending().forEach(show);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          show(e.target);
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.01 },
    );
    pending().forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const shots = work.filter((w) => w.shot).slice(0, 6);

  return (
    /* **The bar and the footer are here because the other two candidates
       have them, and a page judged without navigation is not being judged
       on its background.** It also happens to suit this one: the bar sits
       over a full bleed clip rather than over flat ink, which is what the
       reference site does. `StageTopBar` is the single header
       `CLAUDE.md` requires, phone menu included. */
    <div className="stage home-film">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <StageTopBar />
      <main id="main" ref={page}>
      {/* ── the hero: the clip, at full strength ───────────────────── */}
      <header className="film-hero" data-vid>
        {motion ? (
          <Clip
            src="/ocean/reef-band.mp4"
            poster="/ocean/reef-band-poster.webp"
            className="film-hero-clip"
          />
        ) : (
          <div
            className="film-hero-clip"
            style={{ backgroundImage: "url('/ocean/reef-band-poster.webp')" }}
          />
        )}
        {/* The contrast is earned here, not by dimming the frame: ink,
            opaque where the type sits and transparent at the top. */}
        <div className="film-hero-scrim" aria-hidden="true" />
        <div className="film-hero-vig" aria-hidden="true" />

        <div className="film-hero-words">
          <div className="wrap">
            <p className="eyebrow mono film-eyebrow">{homeHero.location}</p>
            <h1 className="film-head">{homeHero.headline}</h1>
            <p className="film-sub">{homeHero.sub}</p>
            <div className="film-doors">
              {homeHero.doors.map((d, i) => (
                <Link
                  key={d.href}
                  href={d.href}
                  className={i === 0 ? "btn btn-solid" : "btn btn-ghost"}
                >
                  {d.label}
                  <span className="arw">&rarr;</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* ── 1. the four categories ─────────────────────────────────── */}
      <section className="film-sec">
        <div className="wrap film-sec-grid">
          <div className="film-sec-body">
            <p className="eyebrow mono" data-reveal>
              {homeBands.services.eyebrow}
            </p>
            <h2 className="film-h2" data-reveal style={{ "--d": ".05s" } as React.CSSProperties}>
              {homeBands.services.heading}
            </h2>
            <ul className="film-list">
              {services.map((s, i) => (
                <li
                  key={s.id}
                  data-reveal
                  style={{ "--d": `${0.06 * (i + 1)}s` } as React.CSSProperties}
                >
                  <h3 className="film-h3">{s.title}</h3>
                  <p className="film-p">{s.tagline}</p>
                </li>
              ))}
            </ul>
          </div>
          {/* One creature, still, beside real content. */}
          <div className="film-art film-art--octopus" aria-hidden="true">
            <Creature
              src="/ocean/cast/octopus.webp"
              className="film-creature"
              width={900}
              height={700}
            />
          </div>
        </div>
      </section>

      {/* ── 2. recent work ─────────────────────────────────────────── */}
      <section className="film-sec film-sec--work">
        <div className="wrap">
          <p className="eyebrow mono" data-reveal>
            {homeBands.work.eyebrow}
          </p>
          <h2 className="film-h2" data-reveal style={{ "--d": ".05s" } as React.CSSProperties}>
            {homeBands.work.gridHeading}
          </h2>
          <ul className="film-cards">
            {shots.map((w, i) => (
              <li
                key={w.id}
                className="film-card"
                data-reveal
                style={{ "--d": `${0.05 * (i + 1)}s` } as React.CSSProperties}
              >
                <div className="film-card-shot">
                  <img src={w.shot} alt="" width={1104} height={690} loading="lazy" />
                </div>
                <p className="film-tag mono">{w.tag}</p>
                <h3 className="film-h3">{w.title}</h3>
                <p className="film-p">{w.blurb}</p>
              </li>
            ))}
          </ul>
          <p className="film-more" data-reveal>
            <Link href={homeBands.work.allHref} className="film-link">
              {homeBands.work.all} <span className="arw">&rarr;</span>
            </Link>
          </p>
        </div>
      </section>

      {/* ── 3. the second cinematic beat: moorings, framed ─────────── */}
      <section className="film-sec film-sec--chapter">
        <div className="wrap">
          <div className="film-chapter" data-reveal data-vid>
            {motion && wide ? (
              <Clip
                src="/ocean/moorings-band.mp4"
                poster="/ocean/moorings-band-poster.webp"
                className="film-chapter-clip"
              />
            ) : (
              /* Below `shell`, and under `reduce`, this element carries no
                 clip and no poster URL in the markup: the poster is a
                 background behind a media query, so a phone asks for
                 neither file. */
              <div className="film-chapter-clip film-chapter-clip--still" />
            )}
            <div className="film-chapter-words">
              <p className="eyebrow mono">{homeBands.connects.eyebrow}</p>
              <h2 className="film-h2 film-h2--chapter">{homeBands.connects.heading}</h2>
              <p className="film-p">{homeBands.connects.note}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 4. what it costs ───────────────────────────────────────── */}
      <section className="film-sec film-sec--last">
        <div className="wrap film-sec-grid film-sec-grid--flip">
          <div className="film-art film-art--light" aria-hidden="true">
            <Creature
              src="/ocean/cast/light.webp"
              className="film-creature"
              width={700}
              height={900}
            />
          </div>
          <div className="film-sec-body">
            <p className="eyebrow mono" data-reveal>
              {homeBands.pricing.eyebrow}
            </p>
            <h2 className="film-h2" data-reveal style={{ "--d": ".05s" } as React.CSSProperties}>
              {homeBands.pricing.heading}
            </h2>
            <p className="film-lede" data-reveal style={{ "--d": ".1s" } as React.CSSProperties}>
              {homeBands.pricing.lede}
            </p>
            <p className="film-p" data-reveal style={{ "--d": ".15s" } as React.CSSProperties}>
              {homeBands.pricing.note}
            </p>
            <p className="film-doors" data-reveal style={{ "--d": ".2s" } as React.CSSProperties}>
              <Link href={homeHero.browse.href} className="btn btn-solid">
                {homeHero.browse.label}
                <span className="arw">&rarr;</span>
              </Link>
            </p>
            <p className="film-note mono">{homeBands.start.note}</p>
          </div>
        </div>
      </section>
      </main>
      <StageFooter />
    </div>
  );
}
