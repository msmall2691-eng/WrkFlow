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

  **`display: none` does not stop a fetch, and the CSS beside this said
  it did.** The layer is hidden below `shell`, and the comment on that
  media query claimed the bytes were therefore never asked for. They
  were: measured at 390px against the production build, all four
  sprites were requested on every phone visit, 340 KB of art nobody on
  that screen can see. A browser decides what to load from the markup
  long before it knows what the stylesheet will hide, so a rule that
  hides something is never a rule that skips it.

  So the choice is made in the markup, where loading is decided.
  `<picture>` offers each sprite only to `(min-width: 900px)`, the same
  breakpoint the stylesheet hides them below, and the `img` fallback a
  phone takes instead is a 43-byte transparent GIF that costs no
  request at all. The CSS still hides the layer, because a hidden
  element holding a 1x1 pixel is not the same as an element that is
  gone.

  **Not a `matchMedia` check in this component**, which was the other
  way to do it: that would decide after hydration, so the markup a
  phone is served would still carry four real URLs, and the fetch this
  exists to prevent would happen before the check ran.
*/

/* A transparent 1x1 GIF, inline so that taking it costs no request.
   This is what a phone loads in place of a sprite. */
const BLANK =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

/* The hero only ever paints these at `shell` and above, which is the
   width `app/home.css` stops hiding `.hero-cast` at. One number, named
   once: a `<source>` that disagreed with that media query would either
   fetch for a hidden layer or leave a blank pixel on a screen showing
   the cast. */
const SHELL = "(min-width: 900px)";

function Cast({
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
      <img src={BLANK} alt="" className={className} width={width} height={height} />
    </picture>
  );
}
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
      <Cast src="/ocean/sprites/jelly-big.webp" className="cast cast-jelly-a" width={540} height={702} />
      <Cast src="/ocean/sprites/jelly-r.webp" className="cast cast-jelly-b" width={508} height={782} />
      <Cast src="/ocean/sprites/fan-coral.webp" className="cast cast-fan" width={620} height={1007} />
      <Cast src="/ocean/sprites/octopus.webp" className="cast cast-octopus" width={1184} height={798} />
    </div>
  );
}
