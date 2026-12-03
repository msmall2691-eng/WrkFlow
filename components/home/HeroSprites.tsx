"use client";

import { useEffect, useRef } from "react";

/*
  The hero's cast: four creatures from Meg's own reef art, cut out and
  layered behind the headline.

  **Why cut-outs rather than the painting.** The full reef is a
  beautiful image and a terrible hero background: it is bright edge to
  edge, so a headline over it needs a scrim, and a scrim over art is
  how a page ends up looking like stock photography with text on it.
  Isolated creatures on near-black keep the ground dark where the words
  are and put the art in the margins, which is the arrangement Meg
  asked for by name.

  **They are decoration and nothing else.** `aria-hidden`, empty `alt`,
  no link, no caption. Nothing here is a claim about the work, so
  nothing here needs to be read out.

  **It stops when it cannot be seen**, which is the rule in CLAUDE.md
  and the reason this is a client component at all. The first version
  was a plain server component whose own comment claimed the rule and
  did not keep it: four infinite animations went on compositing for the
  rest of the visit once the visitor scrolled past the hero, with
  `will-change: transform` holding a layer for each one. A review bot
  caught it. `Ambient` had the pattern already and this did not borrow
  it, which is the ordinary way a rule written in one place is reached
  around in another.

  Off screen and hidden tab are reconciled in one function, for
  `Ambient`'s reason: an observer that can only stop an animation
  leaves it frozen while claiming to loop. `will-change` is set with
  the same switch rather than standing in the stylesheet, because a
  permanent compositor hint on four images is the half of this finding
  that outlives the animation.

  The two other rules are in the CSS beside this: transform and opacity
  only on one curve, and the whole layer is `display: none` below
  `shell` so a phone neither renders nor fetches it.
*/
export default function HeroSprites() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;

    let onScreen = true;
    const reconcile = () => {
      /* Removed rather than set to "", because `[data-still]` matches a
         present attribute whatever its value — an empty string paused
         the cast the whole time, which the pause test caught on its
         first run. */
      if (onScreen && !document.hidden) el.removeAttribute("data-still");
      else el.setAttribute("data-still", "");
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
    };
  }, []);

  return (
    <div ref={host} className="hero-cast" aria-hidden="true">
      <img src="/ocean/sprites/jelly-big.webp" alt="" className="cast cast-jelly-a" width={540} height={702} />
      <img src="/ocean/sprites/jelly-r.webp" alt="" className="cast cast-jelly-b" width={508} height={782} />
      <img src="/ocean/sprites/fan-coral.webp" alt="" className="cast cast-fan" width={620} height={1007} />
      <img src="/ocean/sprites/octopus.webp" alt="" className="cast cast-octopus" width={1184} height={798} />
    </div>
  );
}
