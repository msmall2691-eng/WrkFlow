"use client";

import { useEffect, useRef, useState } from "react";

/*
  The homepage's scenes: Meg's own clips, her Adobe cut-outs and her
  stills, each framed and given space, spread down the scroll.

  **Copied out of `app/lab/bg-scenes/page.tsx` rather than rewritten.**
  Meg chose that candidate by looking at it, and re-interpreting an
  approved design into tidier utilities is how it drifts away from the
  thing that was approved. `CLAUDE.md` records that as the reason the
  last homepage was ported nearly verbatim, so this is the same move.

  **What these replace is `components/home/Ambient.tsx`**, one fixed clip
  behind the whole page at `opacity: 0.4` and `brightness(0.46)
  saturate(0.5)`, whose own comment conceded it "read as a dark smudge
  rather than a shot". Nothing here is a background: every clip and still
  is a picture, at full strength, with nothing written over it. That is
  the whole of the change Meg asked for, in her words, "you never use it
  the right way up there".

  Three rules carried over with the code, each one load-bearing:

  **One thing moves at a time.** A clip starts only when its own scene
  owns the screen, which is what the 0.45 threshold buys over the usual
  "any corner is visible". Verified by scrolling the whole page and
  counting playing clips rather than by reasoning about the observer.

  **Under `prefers-reduced-motion: reduce` the `<video>` is not
  rendered**, not paused and not hidden: a paused video still costs the
  decode a visitor asked to avoid. The poster is the frame's background,
  so the scene still reads.

  **A phone never downloads a cut-out.** `display: none` does not stop a
  fetch, which this repo measured at 340KB on the hero sprites, so the
  `<picture>` offers the file only above `SHELL` and the `<img>` falls
  back to a 43-byte transparent GIF. The clips deliberately stay, because
  they are content here rather than decoration.
*/

const BLANK =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

/* The one width the cut-outs exist at, named once. A `<source>` that
   disagreed with the media query hiding them would either fetch for a
   hidden layer or leave a blank pixel on a screen showing the art. */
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
export function SceneClip({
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
export function SceneCast({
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
export function SceneStill({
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
