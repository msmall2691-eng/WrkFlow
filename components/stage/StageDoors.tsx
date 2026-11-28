import Link from "next/link";
import { audiences, type Audience } from "@/lib/audiences";
import { delay } from "./reveal";

/*
  03 — one block per door, in the order the index above names them.

  Each one answers the three things Meg asked a demo to answer, in that
  order: **what it is** (the lede and a real capture of it running),
  **what it does for you** (three gains, no numbers), and **how you get
  it** (three steps, the last of them somewhere clickable). The third is
  the one this site has always skipped, so it is a labelled list rather
  than a sentence somebody has to infer a path from.

  **Light and dark alternate**, which Meg asked for by name ("more
  diversirty and more light sections"). The light ground is not a second
  palette: `.lit` re-points the design's own tokens — `--fg`, `--line`,
  `--fill`, `--acc` — to their values over paper, so every rule below is
  written once and both grounds inherit it. The accent is darkened on
  paper rather than reused, because the near-black's teal measures under
  2:1 on it, which is the #115 / #118 failure this repo has now shipped
  twice.

  **The frame says when a screen is running on invented records**, which
  is `lib/brightbase.ts`'s own convention for these exact captures. A
  BrightBase screenshot holds names and amounts that belong to nobody; at
  this size they are not legible, and the caption is there so that
  staying honest does not depend on that.

  The still behind a block is `aria-hidden`, has an empty alt and carries
  no caption, heading, link or number — the rule `StageApproach` is held
  to. It also deliberately does not wear `.art`: that class is the
  homepage's one claim-free piece of art and a test counts exactly one.
*/
function Door({ a, lit }: { a: Audience; lit: boolean }) {
  return (
    <section
      className={lit ? "band aud lit" : "band aud"}
      id={`aud-${a.id}`}
      aria-labelledby={`aud-${a.id}-h`}
    >
      {a.still && (
        <div className="aud-still" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={a.still} alt="" width={1600} height={900} loading="lazy" decoding="async" />
        </div>
      )}

      <div className="wrap aud-grid">
        <div className="aud-txt">
          <p className="eyebrow" data-reveal="">
            {a.kicker}
          </p>
          <h2 id={`aud-${a.id}-h`} data-reveal="" style={delay(0.05)}>
            {a.header}
          </h2>
          <p className="aud-lede" data-reveal="" style={delay(0.09)}>
            {a.lede}
          </p>

          <ul className="gains" data-reveal="" style={delay(0.12)}>
            {a.gains.map((g) => (
              <li key={g}>
                <span className="tick" aria-hidden="true">
                  ●
                </span>
                {g}
              </li>
            ))}
          </ul>

          <p className="aud-proof" data-reveal="" style={delay(0.14)}>
            {a.proof}
          </p>

          <Link className="tlink" href={a.cta.href} data-reveal="" style={delay(0.16)}>
            {a.cta.label}{" "}
            <span className="arw" aria-hidden="true">
              →
            </span>
          </Link>
        </div>

        <div className="aud-side">
          <figure className="frame aud-frame" data-reveal="" style={delay(0.08)}>
            <div className="chrome" aria-hidden="true">
              <span className="dot" />
              <span className="dot" />
              <span className="dot" />
              <span className={a.shot.demoData ? "host host-note" : "host"}>{a.shot.host}</span>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.shot.src} alt={a.shot.alt} loading="lazy" decoding="async" />
            <figcaption>
              {a.shot.demoData
                ? "The real app, running on invented records."
                : "A real screen of a site that is live."}
            </figcaption>
          </figure>

          {a.aside && (
            <div className="aud-aside" data-reveal="" style={delay(0.12)}>
              <h3>{a.aside.title}</h3>
              <p>{a.aside.body}</p>
            </div>
          )}

          <div className="aud-steps" data-reveal="" style={delay(0.14)}>
            <p className="eyebrow">How you get it</p>
            <ol>
              {a.obtain.map((s, i) => (
                <li key={s.label}>
                  <span className="step-n" aria-hidden="true">
                    {i + 1}
                  </span>
                  {s.href ? (
                    s.href.startsWith("#") ? (
                      <a href={s.href}>
                        {s.label}
                        <span className="arw" aria-hidden="true">
                          {" "}
                          →
                        </span>
                      </a>
                    ) : (
                      <Link href={s.href}>
                        {s.label}
                        <span className="arw" aria-hidden="true">
                          {" "}
                          →
                        </span>
                      </Link>
                    )
                  ) : (
                    <span>{s.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function StageDoors() {
  return (
    <>
      {audiences.map((a, i) => (
        <Door key={a.id} a={a} lit={i % 2 === 1} />
      ))}
    </>
  );
}
