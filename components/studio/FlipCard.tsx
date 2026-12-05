"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { useReducedMotion } from "./StudioClip";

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

  const num = String(index + 1).padStart(2, "0");
  const canFlip = Boolean(product.shot);

  /* No flip, no affordance. The card still shows the art and the words,
     and says nothing it cannot back. */
  if (!canFlip) {
    return (
      <article className="card">
        <div className="card-art" style={{ backgroundImage: `url(${art})` }}>
          <span className="art-note">Cover art</span>
        </div>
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
        <div className="flip-face flip-front" aria-hidden={open}>
          <div className="card-art" style={{ backgroundImage: `url(${art})` }}>
            <span className="art-note">Cover art</span>
          </div>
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
                type="button"
                className="flip-btn"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen(true)}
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
        >
          <div
            className="card-art shot"
            style={{ backgroundImage: `url(${product.shot})` }}
          >
            <span className="art-note art-real">Real screen</span>
          </div>
          <div className="card-body">
            <h3>{product.name}</h3>
            <ul className="flip-list">
              {product.includes.slice(0, 4).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <div className="card-foot">
              <button
                type="button"
                className="flip-btn"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen(false)}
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
