"use client";

/*
  The picture on a card, with a subtle parallax as it crosses the screen.

  **There is no masonry layout on this site, and this is what Meg was
  looking at when she asked for one.** The ask was "the high-quality
  masonry images across the site"; `grep` for `masonry` and
  `column-count` finds nothing, and every picture here sits in an
  equal-height CSS grid (`.grid-2`, `.grid-3`) of fixed 4:3 cards. So
  this is the parallax, applied to the real surface, rather than a
  masonry layout nobody has seen. Recording that because the next
  reader will otherwise go looking for the masonry this file's name
  implies.

  **Why the background moved to an inner layer.** `.card-art` is a
  `background-image` box, so the obvious parallax is to animate
  `background-position`. Two reasons not to: it repaints rather than
  composites, on up to nine cards at once, and `.card-art.shot`
  already runs `std-push`, which animates `background-size` on that
  same element. Driving the picture from two places is how a card ends
  up fighting itself at one scroll position and nobody can tell which
  rule is wrong. The picture is now a `position: absolute` layer,
  inset past the top and bottom of an `overflow: hidden` box, moved
  with `translate3d`. The box keeps its aspect ratio and its clipping;
  the layer keeps the picture and `std-push`.

  **The overhang is the whole trick, and getting it wrong cropped the
  work.** The layer is inset past all four edges of an `overflow:
  hidden` box, so sliding it reveals more picture rather than empty
  card. The first version inset only the top and bottom, which made
  the layer taller at the same width: `cover` then scaled the image up
  to fill it and ate another 14% off the sides, so every real capture
  in the work grid lost its left edge. Insetting both axes equally
  keeps the aspect ratio, and therefore keeps exactly the crop the
  cards had before any of this. The reasoning said "overhang"; only
  the screenshot said "and it is cropping the proof".

  Travel stays inside the vertical slack: 4% of a 4:3 card is about
  11px, so `[-10, 10]`. Over that and the parallax shows the card's
  own `#0a0d12` at one end of the scroll, which reads as a loading
  bug rather than as depth.

  **Reduced motion is CSS, for the reason `Reveal.tsx` records.**
  `useReducedMotion()` does not know the answer during server rendering,
  so the hook alone shipped `Reveal`'s sections invisible. Here the hook
  decides whether to subscribe to scroll at all, and
  `prefers-reduced-motion: reduce` in `studio.css` pins the layer flat
  whatever the hook believed at first paint. The same media query
  already switches `std-push` off.
*/

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef, type ReactNode } from "react";

export default function CardArt({
  src,
  className,
  children,
  /* The real screen behind a flip card wants no drift of its own: it is
     a screenshot somebody is reading, not atmosphere. */
  parallax = true,
}: {
  /* Optional, because it genuinely can be absent and used to be
     hidden. Both call sites interpolated into `url(${...})`, so a
     missing capture rendered the string `url(undefined)` and the card
     fell back to its own `#0a0d12` by accident. Two of the seven
     `marketItems` have no capture, which is the whole reason a card
     only flips when there is something real behind it, so this is a
     real state rather than a defensive branch. Now the layer is simply
     not rendered and the box shows its ground on purpose. */
  src?: string;
  className?: string;
  children?: ReactNode;
  parallax?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();

  /* `start end`/`end start` is the whole time the card is on screen, so
     the movement is spread across the crossing rather than finishing
     before the card is properly in view. */
  const { scrollYProgress } = useScroll({
    target: box,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-10, 10]);

  const moves = parallax && !still;

  return (
    <div
      ref={box}
      className={["card-art", className].filter(Boolean).join(" ")}
    >
      {!src ? null : moves ? (
        <motion.div
          className="card-art-layer"
          style={{ backgroundImage: `url(${src})`, y }}
        />
      ) : (
        <div
          className="card-art-layer"
          style={{ backgroundImage: `url(${src})` }}
        />
      )}
      {children}
    </div>
  );
}
