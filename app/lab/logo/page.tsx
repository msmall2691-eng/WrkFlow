"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import "./logo.css";

/*
  Three ways to spend Meg's LINX STUDIO logo clip, built so she can look at
  them rather than read about them. CLAUDE.md's method, verbatim: "Build the
  thing before asking which thing."

  The clip is her Firefly render, re-encoded for the web: 1280px wide, 1.2MB
  of VP9 and 0.9MB of H.264 against the original's 18.5MB. Nothing in it is
  retouched and nothing is written over it, per the Dec 4 rule that a
  picture which has to be dimmed to carry text is not a picture.

  C is on this page BECAUSE IT FAILS, which is the part worth keeping. The
  obvious reading of "just have a big Linx Studio" is to put the logo art in
  the header, and the art is a photograph of a reef: cropped to bar height
  it is a teal rectangle sitting on a near-black site. Making that work
  needs the lettering on transparency, which is a Firefly export rather than
  anything this repo can key out of a photo without inventing pixels.

  Both clips honor the two rules the scene work established. Under
  `prefers-reduced-motion: reduce` the `<video>` is NOT rendered — not paused
  and not hidden, because a paused video still costs the decode somebody
  asked to avoid — and the poster is the frame's own background, so each
  scene reads before the clip loads, if it never loads, and under `reduce`.
  Only the clip that owns the screen plays (threshold 0.45), so the two
  cannot run against each other.
*/

const POSTER = "/ocean/video/logo-linx-poster.webp";

/** Watch the preference rather than reading it once: it can change mid-visit. */
function useReduced() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const q = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(q.matches);
    sync();
    q.addEventListener("change", sync);
    return () => q.removeEventListener("change", sync);
  }, []);
  return reduced;
}

/**
 * The clip, framed. `loop` is a prop because the two placements want
 * different things from it: a masthead that stops is a broken masthead,
 * while a brand moment partway down the page should play its arc and then
 * hold on the unlit chrome it ends on.
 */
function Clip({ className, loop }: { className: string; loop: boolean }) {
  const reduced = useReduced();
  const host = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = host.current;
    const v = vid.current;
    if (!el || !v) return;

    let onScreen = false;

    /* One function reconciles every reason to be playing or not. Written as
       one because `Ambient`'s bug was an observer that could stop a clip but
       never start it again, leaving it frozen while claiming to loop. */
    const settle = () => {
      if (onScreen && !document.hidden) void v.play().catch(() => {});
      else v.pause();
    };

    const io = new IntersectionObserver(
      ([e]) => {
        onScreen = e.isIntersecting && e.intersectionRatio >= 0.45;
        settle();
      },
      { threshold: [0, 0.45, 1] },
    );
    io.observe(el);
    document.addEventListener("visibilitychange", settle);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", settle);
    };
  }, [reduced]);

  return (
    <div
      ref={host}
      className={className}
      style={{ backgroundImage: `url(${POSTER})` }}
    >
      {!reduced && (
        <video
          ref={vid}
          muted
          loop={loop}
          playsInline
          preload="metadata"
          poster={POSTER}
          aria-hidden="true"
          tabIndex={-1}
        >
          <source src="/ocean/video/logo-linx.webm" type="video/webm" />
          <source src="/ocean/video/logo-linx.mp4" type="video/mp4" />
        </video>
      )}
    </div>
  );
}

export default function LogoLab() {
  return (
    <main className="lx">
      {/* A — the clip IS the masthead. */}
      <section style={{ paddingTop: 0 }}>
        <Clip className="curtain" loop />
        <div className="curtain-bar">
          <span>Work</span>
          <span>Services</span>
          <span>Start a project</span>
        </div>
        <div className="wrap" style={{ paddingTop: 28 }}>
          <h2>A · Curtain</h2>
          <p>
            The logo is the top of the page and the bar over it carries no
            wordmark, because the clip already says the name. Everything else
            starts below it.
          </p>
          <p className="note">
            Costs the visitor 1.2MB before they have scrolled, and pushes the
            first sentence about the work off the first screen.
          </p>
        </div>
      </section>

      {/* B — the clip is content, and the header stays as it is now. */}
      <section>
        <div className="wrap">
          <div className="bar-demo">
            <span className="mark-big">
              Linx <b>Studio</b>
            </span>
          </div>
          <h2>B · Scene</h2>
          <p>
            The header stays as the live site has it, set in type, and the
            logo plays once as a picture further down the page. It plays its
            arc and holds on the unlit chrome it ends on, rather than looping.
          </p>
          <div style={{ marginTop: 22 }}>
            <Clip className="scene" loop={false} />
          </div>
        </div>
      </section>

      {/* C — the crop, shown because it does not work. */}
      <section>
        <div className="wrap">
          <div className="crop" />
          <div style={{ paddingTop: 22 }}>
            <h2>C · The crop that does not work</h2>
            <p>
              The logo art cropped to header height. The lettering sits on a
              reef, so on this site it reads as a teal rectangle rather than
              as a mark. Using the art itself in the bar needs the lettering
              exported on transparency.
            </p>
            <p className="note">
              Keying it out of the photograph here would mean inventing the
              pixels behind it, which is the one thing this repo will not do
              with her art.
            </p>
          </div>
        </div>
      </section>

      <section style={{ paddingBottom: 48 }}>
        <div className="wrap">
          <Link href="/" style={{ color: "var(--acc)", fontSize: "0.9rem" }}>
            Back to the homepage
          </Link>
        </div>
      </section>
    </main>
  );
}
