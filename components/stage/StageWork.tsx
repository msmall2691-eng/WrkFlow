import Link from "next/link";
import {
  caseStudies,
  homeBands,
  homeCards,
  homeFeature,
  work,
  type WorkItem,
} from "@/lib/content";
import { delay } from "./reveal";
/* The frame, the chrome label and "what is this proof of" live in one
   place now, because the ask band above needs all three. See WorkFrame. */
import { Frame, proofOf } from "./WorkFrame";

/*
  03 — the work: one project opened up, three beside it, and the way into
  the rest.

  **Every picture here is a real capture of a running system**, which is
  the section's own claim and the first rule in CLAUDE.md. The captures,
  the two result figures, the stack and the alt text all resolve to
  `work[]` and `caseStudies[]`; nothing in this file writes a number or a
  client outcome, and the project count in the closing link is computed
  from `work` rather than typed.

  The four items shown are an editorial choice and are named in
  `lib/content.ts` (`homeFeature`, `homeCards`) rather than here, with a
  test that each one still resolves — a renamed project would otherwise
  silently render one card fewer.
*/

export default function StageWork() {
  const feature = work.find((w) => w.title === homeFeature);
  const study = feature?.caseStudy
    ? caseStudies.find((c) => c.slug === feature.caseStudy)
    : undefined;
  const cards = homeCards
    .map((title) => work.find((w) => w.title === title))
    .filter((w): w is WorkItem => Boolean(w));

  return (
    <section className="band" id="work">
      <div className="wrap">
        <div className="band-head">
          <p className="eyebrow" data-reveal="">
            {homeBands.work.eyebrow}
          </p>
          <h2 data-reveal="" style={delay(0.06)}>
            {homeBands.work.heading}
          </h2>
        </div>

        {feature && (
          <div className="feature">
            <div data-reveal="">
              <Frame item={feature} eager />
            </div>
            <div className="feature-txt" data-reveal="" style={delay(0.1)}>
              <p className="card-cat">{proofOf(feature)}</p>
              <h3>{feature.title}</h3>
              <p className="lead">{feature.blurb}</p>
              {study && study.results.length > 0 && (
                <ul className="facts">
                  {study.results.map((r) => (
                    <li key={r.label}>
                      <span className="v">{r.value}</span>
                      <span className="l">{r.label}</span>
                    </li>
                  ))}
                </ul>
              )}
              {feature.stack && (
                <ul className="stack">
                  {feature.stack.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              )}
              {feature.caseStudy && (
                <Link className="tlink" href={`/work/${feature.caseStudy}`}>
                  {homeBands.work.caseStudy}{" "}
                  <span className="arw" aria-hidden="true">
                    →
                  </span>
                </Link>
              )}
            </div>
          </div>
        )}

        <div className="cards">
          {cards.map((item, i) => (
            <article key={item.title} data-reveal="" style={delay(i * 0.08)}>
              <Frame item={item} />
              <div className="card-cap">
                <p className="card-cat">{proofOf(item)}</p>
                <h3>{item.title}</h3>
                <p>{item.blurb}</p>
              </div>
            </article>
          ))}
        </div>

        <div className="work-foot" data-reveal="">
          <Link className="tlink" href={homeBands.work.allHref}>
            {homeBands.work.all}{" "}
            <span className="arw" aria-hidden="true">
              →
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
