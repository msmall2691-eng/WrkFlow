/*
  Candidate A — the one question, asked once.

  The live homepage asks a visitor what they came for twice: five
  audience headers near the top, then the four `services` categories
  four thousand pixels later in a different vocabulary. This block is
  the whole of that question on candidate A, and nothing else on the
  page names a category.

  The names are plain language rather than either existing taxonomy.
  "Admin tools & CRMs" is insider wording, so the door says what the
  business is ("Offices and admin businesses") and the line beside it
  says what the person walks away with. Each line is eight words or
  fewer, and every destination is a route that already exists.

  Markup is the approved design's `.ch-row`, verbatim, so the doors
  carry the stage's own type, hairlines and hover shift and this file
  invents no styling. No reveal on any of it: it is the first thing
  under the hero, and a reveal above the fold opens the page as blank
  bands.
*/
const doors = [
  {
    name: "Contractors and trades",
    gets: "A site that brings the jobs in.",
    href: "/services",
  },
  {
    name: "Cleaning and home services",
    gets: "Quotes, crews and invoices in one place.",
    href: "/brightbase",
  },
  {
    name: "Short-term rental hosts",
    gets: "Turnover dates and guest info, handled.",
    href: "/turnover",
  },
  {
    name: "Offices and admin businesses",
    gets: "Your tools talking, nothing typed twice.",
    href: "/demo",
  },
  {
    name: "Something built from scratch",
    gets: "Custom software, shaped around the real work.",
    href: "/catalog",
  },
] as const;

export default function V4ADoors() {
  return (
    <section className="chooser" id="doors" aria-label="Who this is for">
      <div className="wrap">
        <div className="band-head">
          <h2>Pick the one that sounds like you.</h2>
        </div>
        <div className="ch-list">
          {doors.map((d) => (
            <a key={d.href} className="ch-row" href={d.href}>
              <span className="ch-head">
                {d.name}
                <span className="arw" aria-hidden="true">
                  {" "}
                  →
                </span>
              </span>
              <span className="ch-say">{d.gets}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
