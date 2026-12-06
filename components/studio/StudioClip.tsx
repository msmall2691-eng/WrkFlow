"use client";

import { useEffect, useRef, useState } from "react";

/*
  One clip, framed, for the ported homepage.

  Three rules travel with every `<video>` in this repo and they are here
  rather than re-derived, because the AI Studio page keeps none of them:
  it autoplays every clip at once, renders them under `reduce`, and has no
  poster, so a visitor on a slow line gets a black rectangle.

  1. **Under `prefers-reduced-motion: reduce` the element is not rendered**
     — not paused and not hidden. A paused video still costs the decode
     somebody asked to avoid. The poster is the frame's own background, so
     the picture is still there.
  2. **Only a clip that owns the screen plays** (threshold 0.45), and one
     function reconciles intersection, tab visibility and the preference.
     Written as one because the bug it answers was an observer that could
     stop a clip and never start it again.
  3. **The preference is watched, not read once.** A visitor can change it
     mid-visit.

  `loop` is a prop because a masthead that stops is broken while a brand
  moment partway down the page should play its arc and hold.
*/

export function useReducedMotion() {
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

export default function StudioClip({
  src,
  poster,
  className,
  loop = true,
  threshold = 0.45,
}: {
  /** Base path with no extension: both `.webm` and `.mp4` are offered. */
  src: string;
  poster: string;
  className?: string;
  loop?: boolean;
  threshold?: number;
}) {
  const reduced = useReducedMotion();
  const host = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = host.current;
    const v = vid.current;
    if (!el || !v) return;
    let onScreen = false;
    const settle = () => {
      if (onScreen && !document.hidden) void v.play().catch(() => {});
      else v.pause();
    };
    const io = new IntersectionObserver(
      ([e]) => {
        onScreen = e.isIntersecting && e.intersectionRatio >= threshold;
        settle();
      },
      { threshold: [0, threshold, 1] },
    );
    io.observe(el);
    document.addEventListener("visibilitychange", settle);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", settle);
    };
  }, [reduced, threshold, src]);

  return (
    <div
      ref={host}
      className={className}
      style={{ backgroundImage: `url(${poster})` }}
    >
      {!reduced && (
        <video
          ref={vid}
          key={src}
          muted
          loop={loop}
          playsInline
          preload="metadata"
          poster={poster}
          aria-hidden="true"
          tabIndex={-1}
        >
          <source src={`${src}.webm`} type="video/webm" />
          <source src={`${src}.mp4`} type="video/mp4" />
        </video>
      )}
    </div>
  );
}
