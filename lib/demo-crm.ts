/*
  Demo CRM: Tidewater Services Co., a fictional cleaning and property-care
  company, and the office screens it would be run from.

  WHY A CRM, specifically.

  The other three demos are all the CUSTOMER's side of a business.
  /demo/shop is a catalog with a cart, /demo/studio reasons about time, and
  /demo/directory is finding one entry among many. None of them shows the
  other half, which is the half most buyers actually ask about: the office.
  Where the enquiry lands, who is owed an answer, what is booked, which job
  is short a cleaner, and what has not been paid for.

  What makes it a demo rather than a screenshot: the counters are computed
  from the same state the columns render, and `quoteFor` does real
  arithmetic from the property facts on the card. Answer a message and the
  count of replies owed drops. Quote a request and it leaves the new pile
  and joins the ones waiting to be booked. Nothing is stored and nothing is
  sent.

  RULES FOR EDITING THIS FILE

    · Every client, property, person and business here is invented and must
      stay obviously so. No street addresses, no phone numbers, no email
      that resolves, no gate codes, no reviews, no counts of how many
      businesses run on anything.
    · Property names are nicknames, not addresses. A cleaner needs a street
      and a door code to do the job; a demo does not, and the moment one
      appears somebody has to decide whose house it is.
    · The dollar figures are job prices in a cleaning company's office, so
      the quote arithmetic has something to total. They are not, and must
      never read as, what M Studio charges.
    · Dates are offsets from today rather than fixed, so the board never
      shows last month's work as upcoming.
*/

/** Where the enquiry or message came in. Shown as a badge, never inferred. */
export type Channel = "Web form" | "Text" | "Email" | "Voicemail";

/** What kind of clean, which is what colours a chip and sets the price. */
export type JobKind = "residential" | "commercial" | "turnover";

export const JOB_KINDS: JobKind[] = ["residential", "commercial", "turnover"];

/*
  Status is the office's own reading of a request, so it is stored rather
  than derived. "Needs sizing" and "possible duplicate" are the two a
  person has to look at, and no arithmetic can tell you either.
*/
export type RequestStatus = "new" | "needs sizing" | "possible duplicate" | "quoted";

export type PropertyFacts = {
  beds: number;
  baths: number;
  /** Sleeps, for a rental turnover. Absent on anything that is not one. */
  guests?: number;
};

export type Request = {
  id: string;
  who: string;
  channel: Channel;
  status: RequestStatus;
  kind: JobKind;
  facts: PropertyFacts;
  /** The scope of work, in the office's words. */
  scope: string;
  /** The enquiry in theirs. */
  said: string;
  /** Why the office flagged it, when it flagged it. */
  flag?: string;
};

export type Thread = {
  id: string;
  who: string;
  channel: Channel;
  /** What the thread is about, which is what an office list shows. */
  about: string;
  said: string;
  /** How long it has been sitting. Hours, so "waiting 2 days" is arithmetic. */
  waitingHours: number;
};

export type Job = {
  id: string;
  client: string;
  /** A nickname, never an address. See the rules above. */
  property: string;
  /** Days from today. Negative is work already done. */
  dayOffset: number;
  window: string;
  kind: JobKind;
  /** Extra tags the office puts on a card, such as a recurrence. */
  tags: string[];
  crewNeeded: boolean;
  /** Finished work the office has not closed out yet. */
  openToCloseOut: boolean;
  /** Cents, so no screen does float arithmetic on money. */
  invoiceCents: number;
  invoicePaid: boolean;
};

/*
  The quote arithmetic, and it is the one piece of real logic here.

  A cleaning company prices a job off the property rather than off a
  feeling: a base for turning up, a figure per bedroom and per bathroom,
  and a surcharge on a rental turnover for the beds that have to be
  stripped and remade. Commercial carries no bedroom line, because an
  office has none.

  All of it in cents, so the total is a sum of integers rather than a
  rounding of floats.
*/
const BASE_CENTS: Record<JobKind, number> = {
  residential: 7500,
  commercial: 11000,
  turnover: 8500,
};
const PER_BED_CENTS = 2200;
const PER_BATH_CENTS = 2800;
const PER_GUEST_CENTS = 600;

export type Quote = {
  cents: number;
  /** Each line, so the screen shows the sum rather than asserting it. */
  lines: { label: string; cents: number }[];
};

export function quoteFor(kind: JobKind, facts: PropertyFacts): Quote {
  const lines: { label: string; cents: number }[] = [
    { label: `${kind} visit`, cents: BASE_CENTS[kind] },
  ];
  if (kind !== "commercial") {
    lines.push({
      label: `${facts.beds} bed${facts.beds === 1 ? "" : "s"}`,
      cents: facts.beds * PER_BED_CENTS,
    });
  }
  lines.push({
    label: `${facts.baths} bath${facts.baths === 1 ? "" : "s"}`,
    cents: facts.baths * PER_BATH_CENTS,
  });
  if (kind === "turnover" && facts.guests) {
    lines.push({ label: `sleeps ${facts.guests}, linens`, cents: facts.guests * PER_GUEST_CENTS });
  }
  return { cents: lines.reduce((t, l) => t + l.cents, 0), lines };
}

export const money = (cents: number): string =>
  `$${(cents / 100).toFixed(2).replace(/\.00$/, "")}`;

/** Days, from hours, the way an office says it. */
export function waitedFor(hours: number): string {
  if (hours < 24) return `${hours}h`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"}`;
}

/*
  A date from a day offset, in the reader's own reading of today. The
  booking demo's note has the full reasoning: read as a fixed string, a
  board built once is showing last month by the time anybody opens it.
*/
export function jobDate(dayOffset: number, today = new Date()): Date {
  const d = new Date(today);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + dayOffset);
  return d;
}

export function jobDateLabel(dayOffset: number, today = new Date()): string {
  if (dayOffset === 0) return "Today";
  if (dayOffset === 1) return "Tomorrow";
  if (dayOffset === -1) return "Yesterday";
  return jobDate(dayOffset, today).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export const THREADS: Thread[] = [
  {
    id: "t-harborlight",
    who: "Harbor Light Rentals",
    channel: "Text",
    about: "Cottage turnover moved",
    said: "Guests are checking out at noon now instead of 10. Can the crew still make it the same day?",
    waitingHours: 19,
  },
  {
    id: "t-quarry",
    who: "Quarry Lane Dental",
    channel: "Email",
    about: "Add the back hallway",
    said: "We want the back hallway and the two treatment rooms added to the Friday visit. What does that change?",
    waitingHours: 41,
  },
  {
    id: "t-birchwood",
    who: "Birchwood Cottage",
    channel: "Voicemail",
    about: "Key handoff",
    said: "Left a message about where to leave the keys after Thursday. Call back when you get a minute.",
    waitingHours: 6,
  },
  {
    id: "t-foxfinch",
    who: "Fox & Finch Studio",
    channel: "Web form",
    about: "Monthly instead of fortnightly",
    said: "Every two weeks is more than we need now. Is monthly an option, and does the price change?",
    waitingHours: 64,
  },
];

export const REQUESTS: Request[] = [
  {
    id: "r-millbrook",
    who: "Millbrook Duplex",
    channel: "Web form",
    status: "new",
    kind: "residential",
    facts: { beds: 4, baths: 2 },
    scope: "Deep clean, both units, before the new tenants",
    said: "Both sides are empty for a week. Floors, inside the cabinets, and the oven if that is something you do.",
  },
  {
    id: "r-saltmarsh",
    who: "Saltmarsh Cottage",
    channel: "Text",
    status: "new",
    kind: "turnover",
    facts: { beds: 3, baths: 2, guests: 6 },
    scope: "Rental turnover, linens and restock, Saturdays",
    said: "Back-to-back bookings all summer. Saturday changeovers, and the same crew each time if that is possible.",
  },
  {
    id: "r-granitehall",
    who: "Granite Hall Offices",
    channel: "Email",
    status: "needs sizing",
    kind: "commercial",
    facts: { beds: 0, baths: 4 },
    scope: "Common areas and restrooms, twice a week",
    said: "Two floors, and the second one is only half let at the moment. Happy to walk it with you.",
    flag: "No square footage given, and half a floor is empty. Walk it before quoting.",
  },
  {
    id: "r-harborlight-2",
    who: "Harbor Light Rentals",
    channel: "Web form",
    status: "possible duplicate",
    kind: "turnover",
    facts: { beds: 2, baths: 1, guests: 4 },
    scope: "Turnover, the small cottage",
    said: "Looking for someone for changeovers at the little cottage down the hill from the main house.",
    flag: "This client already has an open thread about a cottage turnover.",
  },
];

export const JOBS: Job[] = [
  {
    id: "j-harborlight",
    client: "Harbor Light Rentals",
    property: "The main cottage",
    dayOffset: 0,
    window: "12:00 – 3:00",
    kind: "turnover",
    /* "Needs cleaner" is NOT a tag here. The card derives that chip from
       `crewNeeded`, so the chip and the counter have one author. */
    tags: ["same day"],
    crewNeeded: true,
    openToCloseOut: false,
    invoiceCents: 16900,
    invoicePaid: false,
  },
  {
    id: "j-foxfinch",
    client: "Fox & Finch Studio",
    property: "Front of house",
    dayOffset: 1,
    window: "7:00 – 9:00",
    kind: "commercial",
    tags: ["every 2 weeks"],
    crewNeeded: false,
    openToCloseOut: false,
    invoiceCents: 14200,
    invoicePaid: true,
  },
  {
    id: "j-birchwood",
    client: "Birchwood Cottage",
    property: "Whole house",
    dayOffset: 2,
    window: "10:00 – 1:00",
    kind: "residential",
    tags: ["every 4 weeks"],
    crewNeeded: true,
    openToCloseOut: false,
    invoiceCents: 18500,
    invoicePaid: false,
  },
  {
    id: "j-quarry",
    client: "Quarry Lane Dental",
    property: "Surgery and waiting room",
    dayOffset: 4,
    window: "6:00 – 8:00",
    kind: "commercial",
    tags: ["weekly", "key held"],
    crewNeeded: false,
    openToCloseOut: false,
    invoiceCents: 21000,
    invoicePaid: true,
  },
  {
    id: "j-alder",
    client: "Alder Street Duplex",
    property: "Upper unit",
    dayOffset: -1,
    window: "9:00 – 12:00",
    kind: "residential",
    tags: ["move-out"],
    crewNeeded: false,
    openToCloseOut: true,
    invoiceCents: 24000,
    invoicePaid: false,
  },
  {
    id: "j-saltmarsh",
    client: "Saltmarsh Cottage",
    property: "Cottage",
    dayOffset: -2,
    window: "11:00 – 2:00",
    kind: "turnover",
    tags: ["linens"],
    crewNeeded: false,
    openToCloseOut: true,
    invoiceCents: 15400,
    invoicePaid: true,
  },
];

export const crm = {
  name: "Tidewater Services Co.",
  tagline: "Every lead on its way to paid, on one screen.",
  /*
    Shown in the demo banner. Blunt on purpose: these read like a real
    company's clients, which is exactly why the page says first that
    nobody on it exists.
  */
  demoNote:
    "A demo CRM built by M Studio. Tidewater Services Co. is not a real company, every client, property and message here is invented, and nothing on this page is saved, sent or billed.",
};
