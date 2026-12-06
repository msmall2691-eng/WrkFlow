/*
  The signature band, and it replaces a screensaver.

  **What was here.** A 190px full-bleed `<div>` whose entire content was
  `divider-current.webp` as a `cover` background, sitting between the
  product grid and the pricing tool. That is word for word the thing
  CLAUDE.md records cutting on Dec 4 2026: "A painted still used as a
  full-width divider between two business sections is a screensaver, so
  it went." The AI Studio port put one back, which is worth noting rather
  than quietly fixing, because a lesson a port can undo is a lesson that
  needs a component holding it rather than a paragraph.

  **What Meg asked for.** She found iboss21's GitHub profile, the person
  behind likeakinginc.com, and said she liked it but "its kinda too much
  i want on a smaller scale and my own images". The one hand-made thing
  in that profile is `assets/hero.svg`: 3.9KB, no images at all, a
  gradient ground, two counter-rotating rings, seven drifting particles,
  a staggered entrance, three sentences cross-fading on a 12s loop, and a
  real `prefers-reduced-motion` branch. Everything else on that page is
  `shields.io`, `github-readme-stats`, `skillicons.dev` and streak
  counters: 54 images and 27 badges, which is the "too much".

  **Three things changed on the way in, and each is the scale she asked
  for.** His is a 1200x320 masthead at the top of a page; this is a 150px
  rule between two sections, so there is no entrance animation and no
  cycling copy, because a band that re-reads itself every four seconds in
  the middle of a scroll is a thing to look at rather than a breath
  between two things to read. His centres a drawn "LAKI" badge; this uses
  her own glass monogram, and her octopus is **cropped off the right edge
  behind the text rather than centred**, which is the Dec 4 lesson in the
  file: a creature alone in the middle of a dark band is a mascot waving,
  and the same creature anchored to a corner behind real content is
  atmosphere. And his is an SVG because a GitHub README can only take
  images. On a website that wrapper buys nothing, so this is ordinary
  markup in the `.std` system and inherits its tokens instead of
  hardcoding his red.

  **It makes no claim**, which is what lets it sit between the range and
  the price list without the page telling one story twice. The four
  numbers it might have carried are `studioStats`, already in the hero;
  the four categories are already the services section. What it says is
  the one line CLAUDE.md has made the house standard and the homepage has
  never carried: Southern Maine, clients anywhere. A letterhead, not a
  section.
*/

export default function StudioBand() {
  return (
    <div className="band" role="presentation">
      {/*
        The octopus is decoration and nothing else: `aria-hidden`, no
        alt, `pointer-events: none` in the stylesheet, and cropped so
        that it reads as the dark getting deeper at one end rather than
        as a picture of an animal.
      */}
      <div className="band-art" aria-hidden="true" />

      <div className="band-drift" aria-hidden="true">
        {/*
          Five, not his seven, and each carries a negative delay so the
          band opens mid-drift rather than with everything starting from
          the same corner at once. The values are deliberate rather than
          generated: a random set would differ between renders and make
          a visual diff impossible to read.
        */}
        {[
          { left: "18%", top: "26%", s: 2.4, d: "-2s" },
          { left: "37%", top: "70%", s: 1.6, d: "-6s" },
          { left: "58%", top: "34%", s: 2, d: "-9s" },
          { left: "74%", top: "62%", s: 1.4, d: "-4s" },
          { left: "88%", top: "22%", s: 1.8, d: "-11s" },
        ].map((p) => (
          <span
            key={p.left}
            style={{
              left: p.left,
              top: p.top,
              width: p.s,
              height: p.s,
              animationDelay: p.d,
            }}
          />
        ))}
      </div>

      <div className="wrap band-row">
        <span className="band-mark" aria-hidden="true">
          <span className="band-ring" />
          <span className="band-ring band-ring2" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/ocean/studio/mark-l.webp" alt="" width={34} height={34} />
        </span>
        <p className="band-name">Linx Studio</p>
        {/*
          The house location line, spelled exactly as CLAUDE.md sets it.
          It is the only sentence on this band and the only place the
          homepage says where she is.
        */}
        <p className="band-where mono">Southern Maine · clients anywhere</p>
      </div>
    </div>
  );
}
