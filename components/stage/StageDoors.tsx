import Link from "next/link";

/*
  01b — the category board. The one thing a visitor has to do on this page
  is work out which of these they are, so it is the first thing under the
  hero and it is the biggest type on the page after the headline.

  **Meg asked for it by name** (Nov 28 2026): "would love big headers
  immediately for like Service industies, Admin tools & Crms, Websites &
  lead gen, Short Term Rental Hosts/ Property Managers, Custom ... and
  have that be something that draws the customer in and so they know
  where they belong and where to go", then "clean defined demos or
  whatever that they can see them how they work and how it could benefit
  them and how they obtain it".

  Three things follow from that, and all three are structural rather than
  decorative:

  1. **Every card answers the same three questions, in the same order,
     with the labels on screen.** How it works, what changes, how to get
     it. The third is the one this site has always been worst at — a
     visitor could read nine project descriptions and never learn what
     pressing anything would ask of them — so it is a labelled line with
     a real route on the end of it rather than a tone of voice.
  2. **Nothing essential is behind an interaction.** The risk in an
     "interactive" board is that it becomes a board that hides the
     content. So the heading, the audience, the capture, all three
     answers and the route are in the document at first paint, with no
     JavaScript: the only thing a click adds is the *extra* captures in
     the `<details>`, which is progressive by construction because
     `<details>` is. The reveal is opacity and transform only and fails
     open (see the `[data-reveal]` note in globals.css).
  3. **Six categories, and each one is only here because something
     shipped under it.** Every card names a real, running build and
     carries a real capture of it. Meg's own list had "Cal/Scheduling
     data migration idk" with a question mark against it; it earns a row
     because the turnover sync and the calendar work are real and
     captured. What is deliberately NOT here: anything restaurant,
     medical, legal or retail, for `StageIndustries`' reason — no work
     behind it, no row.

  **The board is the page's light surface**, which Meg asked for too
  ("more diversirty and more light sections and more of clean feel"). Its
  tokens (`--lit-*`) are declared in the same `.stage` block as `--ink`
  and `--acc` rather than as a second palette, so there is one author for
  the page's colour either way. The homepage still has no
  `[data-theme="light"]` branch and this does not add one: it is a light
  *section* inside one near-black world, not a light theme.
*/

type Door = {
  id: string;
  index: string;
  /** The big header. The thing a visitor scans for. */
  title: string;
  /** Who this is, in their own words. Sits under the header, unhidden. */
  who: string;
  /** How the thing works, as a sequence of real stages. */
  works: string;
  /** What changes for them. One sentence, no number. */
  changes: string;
  /** How they get it: the route, in plain words. */
  obtain: string;
  cta: { href: string; label: string };
  /** The capture that opens the card. A real screen of a running system. */
  /**
   * The capture that opens the card.
   *
   * `cap` overrides the default caption, and exists for one case rather
   * than for flexibility: linx's own marketing page carries illustrative
   * bid amounts, which are legible in the frame at this size. "A real
   * capture of the running site" is true and says nothing about the
   * numbers in it, and a number a visitor reads off a screenshot is read
   * as evidence whoever wrote it. So that card says where they come
   * from.
   */
  shot: { src: string; alt: string; host: string; demo?: boolean; cap?: string };
  /** Extra captures, behind a `<details>`. Never the only picture. */
  more?: { src: string; alt: string; demo?: boolean }[];
};

const DOORS: Door[] = [
  {
    id: "service-industries",
    index: "01",
    title: "Service industries",
    who: "Cleaning, trades, landscaping, home services. Jobs, crews and a schedule that moves every day.",
    works:
      "A request lands from the site, a quote is drafted, the job goes on the schedule, the crew works it from their phone, the invoice goes out, the money comes in.",
    changes:
      "The office stops being a spreadsheet, a group text and somebody's memory.",
    obtain:
      "Start with the website and the booking step, then add the office system behind it when the volume justifies it.",
    cta: { href: "/work/maine-cleaning-co", label: "See it end to end" },
    shot: {
      src: "/shots/maineclean.webp",
      alt: "The Maine Cleaning Co. website, with the booking step the office system sits behind.",
      host: "maineclean.co",
    },
    more: [
      {
        src: "/shots/brightbase/schedule.webp",
        alt: "The week schedule: jobs, rental turnovers and crew assignments.",
        demo: true,
      },
      {
        src: "/shots/brightbase/crew-open-jobs.webp",
        alt: "The crew app on a phone: open jobs a cleaner can take.",
        demo: true,
      },
    ],
  },
  {
    id: "admin-crm",
    index: "02",
    title: "Admin tools & custom CRMs",
    who: "Anyone whose customer records, quotes and invoices are spread across tools that do not talk.",
    /*
      Two honest options, and the second is Meg's own (Nov 28 2026): the
      Twenty fork. Named rather than pictured, because there is no
      capture of it in this repository and a stand-in screenshot of
      something else is exactly the kind of proof CLAUDE.md refuses.

      TODO(Meg): a real capture of the forked Twenty instance, at the
      2208px the rest of /public/shots uses, and this card gets a second
      picture instead of a sentence.
    */
    works:
      "Either a custom CRM built around how the work actually runs, or Twenty, an open-source CRM reworked for a service business, hosted and owned outright rather than rented per seat.",
    changes:
      "One place to look for a customer, a quote and what was agreed, instead of four.",
    obtain:
      "A scoping call, then the smallest useful version first: the records and one workflow, live, before anything else is added.",
    cta: { href: "/brightbase", label: "Look round a real one" },
    shot: {
      src: "/shots/brightbase/home-dark.webp",
      alt: "A custom CRM's home screen: today's jobs, new leads, the crew and unread messages.",
      host: "Custom CRM for service industries",
      demo: true,
    },
    more: [
      {
        src: "/shots/brightbase/customer-portal.webp",
        alt: "The customer portal: a customer's own quotes, visits and invoices.",
        demo: true,
      },
      {
        src: "/shots/brightbase/custom-fields.webp",
        alt: "Custom fields, so the records match the business rather than the software.",
        demo: true,
      },
    ],
  },
  {
    id: "websites-leads",
    index: "03",
    title: "Websites & lead generation",
    who: "A site a few years old, slow on a phone, and the only thing it asks a visitor to do is read.",
    works:
      "The pages that answer what somebody is actually checking, then the step that turns a reader into a request: a quote form, an instant estimate, a booking slot.",
    changes:
      "A visitor who would have called asks for a quote instead, at ten at night.",
    obtain:
      "A page improvement or a quote form on the site that already exists, or a full build from first sketch to launch.",
    cta: { href: "/work/the-remote-admin", label: "Read the build" },
    shot: {
      src: "/shots/remote-admin.webp",
      alt: "The Remote Admin website, built end to end for a Southern New Hampshire admin firm.",
      host: "the-remote-admin.com",
    },
    more: [
      {
        src: "/shots/nash.webp",
        alt: "The Nash Construction website, with its project portfolio and consultation form.",
      },
      {
        src: "/shots/instant-estimate.webp",
        alt: "Instant Estimate: an incoming request read, a quote drafted, a reply queued for approval.",
      },
    ],
  },
  {
    id: "rentals",
    index: "04",
    title: "Short-term rental hosts & property managers",
    who: "One cottage or thirty. Bookings in one place, turnovers in another, and the cleaner found by text.",
    works:
      "Booking calendars from Airbnb, Vrbo and Booking.com become the turnover schedule, same-day turnarounds flagged, and the guest gets a welcome book on a link they actually open.",
    changes:
      "The turnover list builds itself from the bookings, instead of being rebuilt every Sunday.",
    obtain:
      "The turnover planner is free and runs in the page right now. The welcome book is a fixed piece of work, and the sync is scoped to how many properties there are.",
    cta: { href: "/turnover", label: "Try the planner, free" },
    shot: {
      src: "/shots/keystone.webp",
      alt: "The Keystone House welcome book, open on the check-in page.",
      host: "keystonestay.maineclean.co",
    },
    more: [
      {
        src: "/shots/catalog/turnover.webp",
        alt: "The turnover planner: a month of cleanings built from a booking calendar.",
      },
      {
        src: "/shots/brightbase/turnovers.webp",
        alt: "Turnovers in the office system, with same-day turnarounds marked.",
        demo: true,
      },
    ],
  },
  {
    id: "scheduling-migration",
    index: "05",
    title: "Scheduling, calendars & data migration",
    who: "The same customer gets typed in twice, and the schedule is only right because somebody keeps fixing it.",
    works:
      "Calendars sync both ways, booking feeds land as jobs, form fills arrive as real records, and an old system is exported, mapped and checked field by field before anything is switched over.",
    changes:
      "Nothing gets typed in twice, and the calendar everybody already checks stays right.",
    obtain:
      "One connection or one migration at a time, each with the record types and the field mapping agreed in writing first.",
    cta: { href: "/services#integrations", label: "What connects to what" },
    shot: {
      src: "/shots/brightbase-crew-schedule.webp",
      alt: "Rental bookings arriving on the cleaning schedule, with crew assigned.",
      host: "Turnover scheduling · private system",
      demo: true,
    },
  },
  {
    id: "custom",
    index: "06",
    title: "Custom",
    who: "The thing nothing off the shelf fits, with its own rules, its own roles and somebody's money moving through it.",
    works:
      "A marketplace with vetting, bidding and split payouts. A childcare portal where a family signs in with a code and the door takes QR badge check-ins. Whatever the actual shape of the problem turns out to be.",
    changes:
      "The software matches how the business works, rather than the other way round.",
    obtain:
      "Scoping first, free, and written down. Then the smallest version that is genuinely usable, shipped, before the next piece is agreed.",
    cta: { href: "/catalog", label: "Everything built so far" },
    shot: {
      src: "/shots/linx.webp",
      alt: "linx: hosts post a turnover, vetted local cleaners bid, and payment follows the finished job.",
      host: "linx · marketplace",
      cap: "A real capture of the running site. The bids on it are its own worked example, not a rate card.",
    },
    more: [
      {
        src: "/shots/arrowhead.webp",
        alt: "Arrowhead Explorers, a childcare program site with a private parent portal behind it.",
      },
    ],
  },
];

const delay = (s: number) => ({ "--d": `${s}s` }) as React.CSSProperties;

export default function StageDoors() {
  return (
    <section className="band lit" id="doors">
      <div className="wrap">
        <div className="band-head">
          <p className="eyebrow" data-reveal="">
            <span className="tick">●</span> Find yourself here
          </p>
          <h2 data-reveal="" style={delay(0.06)}>
            Which one of these are you?
          </h2>
          <p data-reveal="" style={delay(0.1)}>
            Six kinds of work, each one running somewhere already. Pick the one
            that sounds like your week.
          </p>
        </div>

        {/*
          **The cards carry no reveal, and that is the whole point of the
          band.** They did at first, and measured at 1440x900 the first
          row sat 30px below the observer's `-12%` bottom margin, so the
          page landed with the heading "Which one of these are you?"
          above six invisible answers. That is exactly the failure this
          direction was warned about: interactive degrading into hiding
          the content. The band head still reveals; what moves on a card
          is the hover lift and the capture inside it, which costs
          nothing when it never happens.
        */}
        <div className="doors">
          {DOORS.map((d) => (
            <article key={d.id} id={d.id} className="door">
              <header className="door-head">
                <span className="door-idx mono">{d.index}</span>
                <h3>{d.title}</h3>
                <p className="door-who">{d.who}</p>
              </header>

              <figure className="door-shot">
                <span className="door-host mono">{d.shot.host}</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={d.shot.src}
                  alt={d.shot.alt}
                  loading="lazy"
                  decoding="async"
                />
                {/*
                  A capture of the app on demo data says so under itself,
                  the way /brightbase does. The rule it keeps is the one
                  about enlarging a picture: the names, addresses and pay
                  figures legible in these frames belong to a fictional
                  company, and a card that shows them without saying so is
                  making a claim about a real customer.
                */}
                <figcaption>
                  {d.shot.cap ??
                    (d.shot.demo
                      ? "A real capture, running on demo data for a fictional company."
                      : "A real capture of the running site.")}
                </figcaption>
              </figure>

              <dl className="door-ans">
                <dt>How it works</dt>
                <dd>{d.works}</dd>
                <dt>What changes</dt>
                <dd>{d.changes}</dd>
                <dt>How to get it</dt>
                <dd>{d.obtain}</dd>
              </dl>

              {d.more && d.more.length > 0 && (
                <details className="door-more">
                  <summary>
                    <span>
                      {d.more.length === 1
                        ? "One more screen"
                        : `${d.more.length} more screens`}
                    </span>
                  </summary>
                  <div className="door-grid">
                    {d.more.map((m) => (
                      <figure key={m.src}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={m.src}
                          alt={m.alt}
                          loading="lazy"
                          decoding="async"
                        />
                        <figcaption>
                          {m.alt}
                          {m.demo ? " Demo data." : ""}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                </details>
              )}

              <Link className="door-cta" href={d.cta.href}>
                {d.cta.label}
                <span className="arw" aria-hidden="true">
                  {" "}
                  →
                </span>
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
