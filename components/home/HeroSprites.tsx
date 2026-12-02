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

  Three rules from CLAUDE.md are load-bearing in the CSS beside this:

  - transform and opacity only, one curve, one family of durations;
  - every loop stops under `prefers-reduced-motion: reduce`, landing on
    its end state rather than pausing mid-drift;
  - the creatures are gone below `shell`, not merely shrunk. At 390px
    the hero is the headline and two buttons, and a tentacle behind
    four lines of type is noise the phone screen cannot afford.

  The sprites are `<img>` rather than CSS backgrounds so the browser
  can lazy-load and size them, and so a missing file is visible in the
  network panel rather than silently absent.
*/
export default function HeroSprites() {
  return (
    <div className="hero-cast" aria-hidden="true">
      <img src="/ocean/sprites/jelly-big.webp" alt="" className="cast cast-jelly-a" width={540} height={702} />
      <img src="/ocean/sprites/jelly-r.webp" alt="" className="cast cast-jelly-b" width={508} height={782} />
      <img src="/ocean/sprites/fan-coral.webp" alt="" className="cast cast-fan" width={620} height={1007} />
      <img src="/ocean/sprites/octopus.webp" alt="" className="cast cast-octopus" width={1184} height={798} />
    </div>
  );
}
