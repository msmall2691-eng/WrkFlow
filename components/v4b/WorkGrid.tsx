"use client";

import Image from "next/image";
import { useState } from "react";
import { work, type ServiceCategory } from "@/lib/content";

/*
  Candidate B — the work IS the navigation.

  One taxonomy, asked exactly once: the filter row below. Every card wears
  the same string the filter does, so the page has one vocabulary for "what
  kind of thing is this" rather than the two the current homepage carries
  4,000px apart.

  The labels are written as a buyer would describe their own situation, not
  as a discipline. `services[].title` is the studio's own wording and stays
  on /services; these are the plainer spelling Meg asked for.

  The card titles are `<strong>`, not headings: nine h3s would put the page
  over its eight-heading budget and a filtered grid is a list of items
  rather than nine sections of a document.

  Every picture is a real capture in /public/shots. Two notes on framing:
  each shot is drawn `object-position: top` into a 16/10 frame, which keeps
  the part of a page a visitor recognises and crops the lower third. The
  Keystone House's capture is itself 16:10, so that frame would have shown
  its scannable QR code; it gets a tighter crop (`v4b-shot--tight`) that
  leaves the code out of the render entirely rather than merely small. At card width a 2208px
  capture's header type is a few pixels tall, so no phone number or address
  in any of these is legible.
*/

const LABELS: Record<ServiceCategory, string> = {
  websites: "A website that gets you hired",
  leads: "Quotes and online booking",
  software: "Software a business runs on",
  integrations: "Tools talking to each other",
};

const ORDER: ServiceCategory[] = ["websites", "leads", "software", "integrations"];

export default function WorkGrid() {
  const [only, setOnly] = useState<ServiceCategory | null>(null);
  const shown = work.filter((w) => w.shot && (only === null || w.category === only));

  return (
    <div className="wrap">
      <div className="v4b-filters" role="group" aria-label="Filter the work">
        <button
          type="button"
          className="v4b-chip"
          aria-pressed={only === null}
          onClick={() => setOnly(null)}
        >
          Everything
        </button>
        {ORDER.map((c) => (
          <button
            key={c}
            type="button"
            className="v4b-chip"
            aria-pressed={only === c}
            onClick={() => setOnly(c)}
          >
            {LABELS[c]}
          </button>
        ))}
      </div>

      <ul className="v4b-grid">
        {shown.map((w) => {
          const href = w.caseStudy ? `/work/${w.caseStudy}` : w.page ?? w.url;
          const inner = (
            <>
              <span className={w.shot === "/shots/keystone.webp" ? "v4b-shot v4b-shot--tight" : "v4b-shot"}>
                <Image
                  src={w.shot as string}
                  alt={`${w.title}, a real screen`}
                  width={1200}
                  height={750}
                  sizes="(min-width: 980px) 33vw, (min-width: 640px) 50vw, 100vw"
                />
              </span>
              <span className="v4b-label">{LABELS[w.category]}</span>
              <strong className="v4b-title">{w.title}</strong>
              <span className="v4b-blurb">{w.blurb}</span>
            </>
          );
          return (
            <li key={w.title} className="v4b-card">
              {href ? (
                <a href={href} className="v4b-hit">
                  {inner}
                </a>
              ) : (
                <span className="v4b-hit">{inner}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
