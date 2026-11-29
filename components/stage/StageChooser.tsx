import { audiences } from "@/lib/audiences";

/*
  02 — the five big headers, directly under the hero.

  **The risk this component exists to beat is that it reads as a table of
  contents.** Five large words in a column is a menu; what makes it an
  invitation is the line beside each one, which describes the reader's
  own week rather than naming a service. "Service industries" tells
  somebody nothing about whether they are in the right place. "Jobs,
  crews and invoices, run from a phone and a spreadsheet" does, and it is
  the half a visitor actually reads.

  So the row is built header-first with `recognise` set as its equal
  partner at desk widths rather than as a subtitle underneath, and the
  kicker names the trades out loud, because "is this for someone like me"
  is answered by the word "childcare" appearing on screen.

  It is deliberately above everything else on the page and deliberately
  short: five rows, each an anchor to its own block further down. Nothing
  here is a claim, so nothing here needs evidence.

  **No reveal on any of it, which is the hero's own rule applied one
  section down.** A reveal fires on intersection with a line 12% up from
  the bottom of the viewport, so at 1440x900 the fourth and fifth rows
  opened the page as two blank bands directly under the thing they are
  meant to be read in one sweep with. This is above the fold: it is
  simply there.
*/
export default function StageChooser() {
  return (
    <section className="chooser" id="who" aria-label="Who this is for">
      <div className="wrap">
        <p className="eyebrow ch-lead">
          <span className="tick">●</span> Find yourself here
        </p>
        <div className="ch-list">
          {audiences.map((a) => (
            <a key={a.id} className="ch-row" href={`#aud-${a.id}`}>
              <span className="ch-kick">{a.kicker}</span>
              <span className="ch-head">
                {a.header}
                <span className="arw" aria-hidden="true">
                  {" "}
                  →
                </span>
              </span>
              <span className="ch-say">{a.recognise}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
