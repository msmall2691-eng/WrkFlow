import Link from "next/link";
import { homeBands, homeCards, homeFeature, homeHero, services } from "@/lib/content";
import { delay } from "./reveal";
import { Frame, destinationOf, proofFor, proofOf } from "./WorkFrame";

/*
  01 + 02 — one question, answered immediately.

  **What this replaced.** The hero carried a headline and three buttons
  naming who the visitor is, and the band under it carried four rows
  naming what is for sale. Two lists, read one after the other, asking
  the visitor to work out that they were about the same thing — which is
  the exact failure `linx`'s landing page recorded in its own guide when
  it cut a demo for having a second rental-or-home switch: "a visitor who
  has to work out that two controls are one question has already been
  made to do the product's job." One page, one question, asked once.

  So the hero asks it, in the four sentences somebody actually turns up
  saying, and the band below is the answer to whichever one they picked:
  what changes, a real capture of a system that did it, the other work
  that is proof of the same thing, and the way in.

  **It is HTML, not JavaScript.** Four radio inputs and four labels; the
  panels are selected with `:has()` in `app/globals.css`. Every word and
  every picture of all four answers is in the server-rendered markup, so
  a crawler reads the lot, a visitor whose JavaScript never arrives gets
  the whole page, and the browser's own radio semantics do the keyboard
  and screen-reader work rather than a `role="tab"` reimplementation.
  Both of these are server components for that reason.

  **And nothing is hidden that a skimmer needed.** The risk in a chooser
  is that a click reveals what a static page would simply have shown, so
  before any click: all four questions are on screen, each one naming its
  category outright and carrying the sentence that says what changes, and
  the first answer is already open underneath. In a browser with no
  `:has()` support the four answers stack and the page is the long static
  version of itself. The work band, the free tools and the integrations
  below are unfiltered by any of this.

  **Every string resolves to `lib/content.ts`.** `services[].ask` is the
  question form of a category and is `pain` compressed, added as a field
  beside `short` for the reason recorded there. The counts are computed
  from `work`, never typed, which is CLAUDE.md's rule about the project
  count under a service door. No capture, outcome or number is written
  here.
*/

/** One id per category, so the inputs and the panels cannot drift apart. */
const askId = (id: string) => `ask-${id}`;

/**
 * The capture that opens each answer.
 *
 * Derived rather than curated: the first piece of work filed under the
 * category that the page is **not** already showing further down, so the
 * answer adds proof instead of repeating the work band. Where a category
 * has only the one project, it shows that one — which is the honest
 * outcome, not a gap.
 */
const shown = new Set<string>([homeFeature, ...homeCards]);
function openerFor(category: Parameters<typeof proofFor>[0]) {
  const all = proofFor(category);
  return all.find((w) => !shown.has(w.title) && w.shot) ?? all.find((w) => w.shot);
}

/* ── the hero, which is the question ─────────────────────── */
export function StageAsk() {
  return (
    <section className="hero hero-ask" id="top">
      <div
        className="media"
        data-vid=""
        style={{ backgroundImage: "url('/ocean/video/shot-one-poster.webp')" }}
      >
        {/*
          Unchanged from the hero this replaces: `shot-one` is the darkest
          of Meg's clips, which is what lets near-white type sit on it.
          WebM first and H.264 second, because some Linux builds (the
          browser the suite drives among them) ship without H.264 and
          Safari will autoplay nothing else. The poster is on the wrapper
          as well as the element, so the frame is what a visitor sees
          while it loads, if it never loads, and under
          `prefers-reduced-motion`, where CSS removes the video outright.
          `autoPlay` stays on the element so a visitor with no JavaScript
          still gets the loop; `StageMotion` only ever takes playback
          away and gives it back.
        */}
        <video
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster="/ocean/video/shot-one-poster.webp"
          aria-hidden="true"
          tabIndex={-1}
        >
          <source src="/ocean/video/shot-one.webm" type="video/webm" />
          <source src="/ocean/video/shot-one.mp4" type="video/mp4" />
        </video>
        <div className="scrim scrim-h" />
        <div className="scrim scrim-v" />
      </div>

      <div className="wrap">
        <div className="hero-ask-grid">
          <div className="hero-inner">
            <p className="eyebrow">
              <span className="tick">●</span> {homeHero.eyebrow}
            </p>
            <h1>{homeHero.headline}</h1>
            <p className="hero-sub">{homeHero.sub}</p>
            <p className="hero-meta">{homeHero.location}</p>
          </div>

          {/*
            The four inputs live here, beside the question they answer,
            and the panels are three hundred pixels further down the
            document. That is what `:has()` on `.stage` buys: the control
            can sit where the visitor is looking without the markup
            having to put the answer inside the hero.
          */}
          {/*
            `role="radiogroup"` on a div rather than a fieldset and a
            legend. The semantics are the same and the layout is not: a
            legend is positioned against the fieldset's border box, so
            the question hung outside the card it belongs to. The inputs
            are still real radios, so the arrow keys, the roving tab stop
            and the group are the browser's own.
          */}
          <div className="ask" role="radiogroup" aria-labelledby="ask-q">
            <p className="ask-q" id="ask-q">
              {homeBands.ask.question}
            </p>
            <div className="ask-opts">
              {services.map((service, i) => (
                <div className="ask-opt-wrap" key={service.id}>
                  <input
                    className="ask-radio"
                    type="radio"
                    name="ask"
                    id={askId(service.id)}
                    defaultChecked={i === 0}
                  />
                  <label className="ask-opt" htmlFor={askId(service.id)}>
                    <span className="ask-opt-q">{service.ask}</span>
                    {/* The category is named on every option, selected or
                        not, which is what makes four unopened answers
                        still an answer. */}
                    <span className="ask-opt-cat">{service.short}</span>
                  </label>
                </div>
              ))}
            </div>
            <p className="ask-hint">{homeBands.ask.hint}</p>
          </div>
        </div>
      </div>
      <div className="scrollcue" aria-hidden="true" />
    </section>
  );
}

/* ── the answer ──────────────────────────────────────────── */
export function StageAnswer() {
  return (
    <section className="band band-ask" id="services">
      <div className="wrap">
        <div className="band-head">
          <p className="eyebrow" data-reveal="">
            {homeBands.services.eyebrow}
          </p>
          <h2 data-reveal="" style={delay(0.06)}>
            {homeBands.services.heading}
          </h2>
        </div>

        <div className="ask-panels">
          {services.map((service) => {
            const opener = openerFor(service.id);
            const proof = proofFor(service.id);

            return (
              <article
                className="ask-panel"
                key={service.id}
                data-ask-panel={service.id}
                aria-labelledby={`${askId(service.id)}-h`}
              >
                <div className="ask-say">
                  <p className="eyebrow">{homeBands.ask.changes}</p>
                  <h3 id={`${askId(service.id)}-h`}>{service.outcome}</h3>
                  <p className="ask-pain">{service.pain}</p>

                  {/*
                    The way in. It is one block link rather than a title, a
                    line and a row of chips with a small "learn more"
                    underneath, because the whole of it is the thing being
                    offered and a visitor should be able to press any of it.
                  */}
                  <Link className="ask-in" href={`/services#${service.id}`}>
                    <span className="ask-in-cat">{service.title}</span>
                    <span className="ask-in-tag">{service.tagline}</span>
                    <ul className="kinds">
                      {service.kinds.map((kind) => (
                        <li key={kind}>{kind}</li>
                      ))}
                    </ul>
                    <span className="ask-in-go">
                      {homeBands.ask.go}
                      <span className="arw" aria-hidden="true">
                        {" "}
                        →
                      </span>
                    </span>
                  </Link>
                </div>

                <div className="ask-proof">
                  {opener && (
                    <>
                      <Frame item={opener} sizes="(min-width: 1040px) 620px, 100vw" />
                      <p className="ask-cap">
                        <span className="ask-cap-cat">{proofOf(opener)}</span>
                        {opener.title}. {opener.blurb}
                      </p>
                    </>
                  )}

                  {/* The count is read from `work`, never written. */}
                  <p className="ask-count">
                    {proof.length === 1
                      ? homeBands.ask.oneProof
                      : `${proof.length} ${homeBands.ask.someProof}`}
                  </p>
                  <ul className="ask-built">
                    {proof.map((item) => {
                      const to = destinationOf(item);
                      const label = (
                        <>
                          <span className="ask-built-name">{item.title}</span>
                          <span className="ask-built-tag">{item.tag}</span>
                        </>
                      );
                      return (
                        <li key={item.title}>
                          {to ? (
                            <Link className="ask-built-row ask-built-to" href={to}>
                              {label}
                              <span className="arw" aria-hidden="true">
                                →
                              </span>
                            </Link>
                          ) : (
                            /* A private system with no case study and no
                               page has nowhere honest to send anybody, so
                               it is named and not linked. */
                            <span className="ask-built-row">{label}</span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
