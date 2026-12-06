"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { useReducedMotion } from "./StudioClip";
import CardArt from "./CardArt";

/*
  A product card with brand art on the front and the real product behind it.

  **This is what makes the brand art honest here.** The AI Studio page put
  generated reef pictures on cards that name products and client work, with
  nothing real behind them, which is the fabricated-proof failure wearing a
  card instead of a filename. Meg's answer was better than removing the art:
  make it a cover, and put the actual thing one flip away. The art is then
  doing what cover art does rather than standing in for evidence.

  **A card only flips if there is something real on the back.** Five of the
  seven `marketItems` carry a `shot` that exists in `public/shots/`; one has
  only a `liveUrl` and one has neither. Those last two render as a plain
  card with no flip affordance, for `siteNav`'s reason about the missing
  Website Templates door: a control that opens on nothing is a claim that
  something exists, made by the surface a buyer trusts most. The affordance
  is the claim, so it is absent when the evidence is.

  **The front says what it is.** "Cover art" is printed on it, because a
  visitor who never flips must not come away thinking the jellyfish was a
  screenshot of a dashboard. That one line is the difference between a
  cover and a lie, and it is the line a tidy-up would delete.

  Three interaction rules:

  - **Click, never hover.** A hover flip cannot be used on a phone, and on
    a desktop it fires when the cursor crosses the card on its way
    somewhere else. It is a real `<button>`, so it is keyboard-operable and
    announces its state.
  - **The hidden face is `inert`, and `aria-hidden` was not enough.** Both
    faces are stacked in one grid cell and the back one is turned away with
    `backface-visibility: hidden`, so it is invisible and still in the tab
    order: a keyboard visitor tabbing the product grid hit a "Back" button
    and a "View specs" link on every closed card, neither of which they
    could see. `aria-hidden` removes a node from the accessibility tree and
    does nothing to focus, and `aria-hidden` wrapped around focusable
    children is itself invalid. Found by a review bot on #196 and verified
    against the stylesheet.
  - **Focus follows the flip.** Pressing "See the real thing" used to leave
    focus on a button that had just rotated out of sight, so the next Tab
    came from nowhere the visitor could see. The face that arrives takes
    focus, and only when the visitor flipped it rather than on first
    render.
  - **Under `reduce` there is no 3D transform**, just a swap. The rotation
    is the thing somebody with vestibular sensitivity asked not to be sent.
  - **The back's capture is never cropped to a lie.** It is the real file,
    object-fit cover with a slow push, which reveals detail in a dense UI
    shot rather than inventing any.
*/

export type FlipProduct = {
  id: string;
  name: string;
  category: string;
  tagline: string;
  includes: string[];
  /** A real capture in `public/shots/`. Absent means no flip. */
  shot?: string;
  liveUrl?: string;
};

export default function FlipCard({
  product,
  art,
  index,
}: {
  product: FlipProduct;
  art: string;
  index: number;
}) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const panelId = useId();

  /* `flipped` is false until the visitor presses something, so a card
     that renders closed never steals focus on page load. */
  const flipped = useRef(false);
  const toFront = useRef<HTMLButtonElement>(null);
  const toBack = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!flipped.current) return;
    (open ? toFront : toBack).current?.focus();
  }, [open]);

  const num = String(index + 1).padStart(2, "0");
  const canFlip = Boolean(product.shot);

  /* No flip, no affordance. The card still shows the art and the words,
     and says nothing it cannot back. */
  if (!canFlip) {
    return (
      <article className="card">
        <CardArt src={art}>
          <span className="art-note">Cover art</span>
        </CardArt>
        <div className="card-body">
          <p className="tag">
            <span className="num">{num}</span>
            <span className="dot">·</span>
            {product.category}
          </p>
          <h3 style={{ marginTop: 8 }}>{product.name}</h3>
          <p className="lede" style={{ marginTop: 8 }}>
            {product.tagline}
          </p>
          <div className="card-foot">
            <span>{product.includes[0]}</span>
            {product.liveUrl ? (
              <a href={product.liveUrl} target="_blank" rel="noreferrer">
                See it live
              </a>
            ) : (
              <Link href="/marketplace">View specs</Link>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className={`card flip${open ? " is-open" : ""}`} data-reduced={reduced ? "1" : undefined}>
      <div className="flip-inner">
        {/* ---- front: the cover ---- */}
        <div className="flip-face flip-front" aria-hidden={open} inert={open}>
          <CardArt src={art}>
            <span className="art-note">Cover art</span>
          </CardArt>
          <div className="card-body">
            <p className="tag">
              <span className="num">{num}</span>
              <span className="dot">·</span>
              {product.category}
            </p>
            <h3 style={{ marginTop: 8 }}>{product.name}</h3>
            <p className="lede" style={{ marginTop: 8 }}>
              {product.tagline}
            </p>
            <div className="card-foot">
              <span>{product.includes[0]}</span>
              <button
                ref={toBack}
                type="button"
                className="flip-btn"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => {
                  flipped.current = true;
                  setOpen(true);
                }}
              >
                See the real thing
              </button>
            </div>
          </div>
        </div>

        {/* ---- back: the actual product ---- */}
        <div
          className="flip-face flip-back"
          id={panelId}
          aria-hidden={!open}
          inert={!open}
        >
          {/* `parallax={false}`: this is a screenshot a visitor flipped the
              card to read, not atmosphere behind a heading. Moving it
              would be motion applied to the one picture on the card
              somebody is actually studying. `std-push` stays, because
              that slow push is what makes a static capture readable at
              this size. */}
          <CardArt className="shot" src={product.shot} parallax={false}>
            <span className="art-note art-real">Real screen</span>
          </CardArt>
          <div className="card-body">
            <h3>{product.name}</h3>
            <ul className="flip-list">
              {product.includes.slice(0, 4).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <div className="card-foot">
              <button
                ref={toFront}
                type="button"
                className="flip-btn"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => {
                  flipped.current = true;
                  setOpen(false);
                }}
              >
                Back
              </button>
              {product.liveUrl ? (
                <a href={product.liveUrl} target="_blank" rel="noreferrer">
                  See it live
                </a>
              ) : (
                <Link href="/marketplace">View specs</Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
