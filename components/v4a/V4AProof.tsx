import { work, type WorkItem } from "@/lib/content";
import { delay } from "@/components/stage/reveal";

/*
  Candidate A — the proof band, and the only band under the doors.

  Three real captures of running systems, read from `work[]`: the title,
  the blurb, the shot and the host in the chrome all resolve to the data,
  so nothing here writes a claim. No figures: `WorkItem.metric` is unset
  on all nine items and inventing one is the first rule in CLAUDE.md.

  **No category label on the cards**, which is the point of the
  candidate: the doors above are the page's one taxonomy, and
  `services[].short` printed over each picture would be a second index
  of the same material in a second vocabulary. That double-ask is what
  Meg has called confusing six rounds running.

  **Three captures are chosen rather than taken in order, and the reason
  is what is legible inside them.** `maineclean.webp` and
  `instant-estimate.webp` both carry a real business phone number large
  enough to read, and `keystone.webp` carries a scannable QR code; none
  of the three is on this page. What is here is a client marketing site,
  an operations app on demo data, and a crew schedule on invented names.
*/
const SHOWN = ["The Remote Admin", "BrightBase", "Turnover scheduling"] as const;

/** The real host where there is one, otherwise what the thing is. */
function chrome(item: WorkItem) {
  if (item.url) {
    try {
      return { label: new URL(item.url).host.replace(/^www\./, ""), real: true };
    } catch {
      /* Malformed data should not take the page down. */
    }
  }
  return { label: item.status ?? item.tag, real: false };
}

export default function V4AProof() {
  const cards = SHOWN.map((title) => work.find((w) => w.title === title)).filter(
    (w): w is WorkItem => Boolean(w && w.shot),
  );

  return (
    <section className="band" id="work">
      <div className="wrap">
        <div className="band-head">
          <h2 data-reveal="">Every picture is a real business using it.</h2>
        </div>
        <div className="cards">
          {cards.map((item, i) => {
            const host = chrome(item);
            return (
              <article key={item.title} data-reveal="" style={delay(i * 0.08)}>
                <figure className="frame">
                  <div className="chrome" aria-hidden="true">
                    <span className="dot" />
                    <span className="dot" />
                    <span className="dot" />
                    <span className={host.real ? "host" : "host host-note"}>
                      {host.label}
                    </span>
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.shot as string}
                    alt={`${item.title}, as it runs today`}
                    loading={i === 0 ? "eager" : "lazy"}
                    decoding="async"
                  />
                </figure>
                <div className="card-cap">
                  <h3>{item.title}</h3>
                  <p>{item.blurb}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
