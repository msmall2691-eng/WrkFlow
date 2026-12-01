"use client";

import { useEffect, useRef, useState } from "react";

/*
  The one ambient layer behind candidate B — Meg's own footage, heavily
  darkened, with a slow chromatic wash over it.

  Three things it owes the rules in CLAUDE.md, and one it owes this
  repo's scar tissue:

  **Removed under `reduce`, not paused.** A paused or transparent video
  still costs the decode the visitor asked to avoid, so the `<video>` is
  not rendered at all when the preference is set, and the poster still
  stands in for it. The preference is watched rather than read once: it
  is a request a visitor can make mid-visit.

  **It stops when it cannot be seen** — off screen (IntersectionObserver)
  and on a hidden tab (`visibilitychange`), reconciled in one function
  for the reason `StageMotion` has one: an observer that can only stop a
  clip leaves it frozen claiming to be a loop.

  **Poster first, video after.** `preload="none"` and no `autoPlay`, so
  the first screen is a 39KB still; the clip is fetched and started on
  mount, after paint. The poster is also the wrapper's background, so the
  band reads correctly before it loads, if it never loads, and under
  `reduce`.

  **It is painted in front of the page's ground, not behind it.** The
  drift canvas that preceded this painted 25,615 real pixels and was
  invisible anyway: `.cp` has an opaque background and creates no
  stacking context, so a fixed child at a negative z-index resolved
  against the root and went behind the page. So this layer carries the
  ink ground itself at `z-index: 0`, `.stage.home` is transparent, and the
  content sits at `z-index: 1`. Verified by sampling pixels behind the
  content, not by reasoning that the code runs.
*/
export default function Ambient() {
  const [motion, setMotion] = useState(false);
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setMotion(!mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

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
          /* Autoplay refused — a policy, a data saver, or a codec this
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
  }, [motion]);

  return (
    <div
      ref={host}
      className="home-amb"
      aria-hidden="true"
      style={{ backgroundImage: "url('/ocean/shot-one-poster.webp')" }}
    >
      {motion && (
        <video
          muted
          loop
          playsInline
          preload="none"
          poster="/ocean/shot-one-poster.webp"
          tabIndex={-1}
        >
          {/*
            **`shot-one`, the move over the octopus into the reef.**

            Meg named this clip directly after seeing the moorings cut:
            the camera pushes in on him and then travels over him down
            into the reef floor. It is nine seconds against the band
            clips' three, which is what makes it read as a shot rather
            than a texture, and it is the one clip in the folder that
            ships a WebM beside the H.264 — the sibling the ambient
            test's own note said was missing and worth having. The
            source order matters: a browser takes the first type it
            can play, so WebM goes first and Safari falls to the MP4.
          */}
          <source src="/ocean/video/shot-one.webm" type="video/webm" />
          <source src="/ocean/video/shot-one.mp4" type="video/mp4" />
        </video>
      )}
      {/* Chromatic ambiance: two slow colour fields in the accent and its
          neighbours, screened over the clip at low opacity. Transform
          only, and only ever a wash — if you cannot tell whether it is
          too much, it is too much. */}
      <div className="home-amb-wash" />
      <div className="home-amb-wash home-amb-wash--b" />
      {/* Holds the contrast under the cards whatever the clip is doing. */}
      <div className="home-amb-scrim" />
    </div>
  );
}
