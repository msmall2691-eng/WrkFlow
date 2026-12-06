"use client";

/*
  A scroll-triggered reveal for the homepage's sections.

  **Why a component rather than a CSS rule.** `.stage` already does
  reveals with `[data-reveal]` and an IntersectionObserver, and copying
  that into `.std` would have given this design a second, slightly
  different implementation of the same idea. Meg asked for
  `motion/react`, which also answers the thing the CSS version is worst
  at: it holds the element's own transform state, so a reveal cannot
  fight the `sc-float` and `band-drift` animations already running
  inside these sections.

  **Three decisions worth keeping.**

  `once: true`. A section that re-fades every time it crosses the
  viewport turns ordinary scrolling back up the page into flicker, and
  this page is long enough that people do scroll back.

  `amount: 0.15` rather than "any corner is visible". A section here is
  often taller than the viewport, so a threshold near zero fires while
  the heading is still below the fold and the animation is finished
  before anyone sees it: motion that measures as working and reads as
  nothing, which is the failure `CLAUDE.md` records twice about the
  drift canvas. Fifteen percent is enough of the section on screen that
  the movement lands in front of the visitor. It is deliberately looser
  than `SceneClip`'s 0.45, because that threshold exists to make one
  clip decode at a time and this one only decides when a fade starts.

  `y: 24`. Far enough to read as arriving, short enough that it does
  not pull the section out from under a visitor who is already reading
  it. The number is a design call, looked at on the page, not derived
  from a table: the motion rules in `CLAUDE.md` were deleted on
  purpose.

  **Reduced motion is answered in CSS, and the hook alone was a bug.**
  The first version of this returned the plain tag when
  `useReducedMotion()` was true, which reads correctly and does not
  work: that hook does not know the answer during server rendering or
  first paint, so the markup shipped with
  `opacity: 0; transform: translateY(24px)` baked in, and a
  reduced-motion visitor got a page of invisible sections. Found by the
  test rather than by reasoning, which is the point of asserting on the
  screen.

  So `.std .reveal` carries an `!important` end state inside
  `prefers-reduced-motion: reduce` in `studio.css`. A media query is
  evaluated before the first pixel and needs no hydration, which is
  what makes it the right author of this guarantee; the hook stays
  because once the answer *is* known there is no reason to run an
  observer or hold animation state at all. Belt and braces, with the
  braces being the half that cannot fail.

  The same reasoning covers a visitor whose JavaScript never arrives:
  `whileInView` needs it, so without the `<noscript>` override in
  `app/layout.tsx` the page would be blank rather than merely static.
  A widget that does not work is survivable, an empty page is not.
*/

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

type Tag = "section" | "div";

export default function Reveal({
  as = "div",
  children,
  className,
  id,
  delay = 0,
}: {
  as?: Tag;
  children: ReactNode;
  className?: string;
  id?: string;
  /* For the few places where two things should not arrive at once. */
  delay?: number;
}) {
  const still = useReducedMotion();

  if (still) {
    const Plain = as;
    return (
      <Plain id={id} className={["reveal", className].filter(Boolean).join(" ")}>
        {children}
      </Plain>
    );
  }

  const M = as === "section" ? motion.section : motion.div;

  /* `reveal` is what the reduced-motion and no-JS overrides target, so
     it is on the element whether or not this render animates. */
  const cls = ["reveal", className].filter(Boolean).join(" ");

  return (
    <M
      id={id}
      className={cls}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.55, ease: [0.22, 0.61, 0.36, 1], delay }}
    >
      {children}
    </M>
  );
}
