/*
  The five doors on the homepage, named for who is reading.

  **Meg asked for this in her own words** (Nov 28 2026): "would love big
  headers immediately for like Service industries, Admin tools & CRMs,
  Websites & lead gen, Short Term Rental Hosts / Property Managers,
  Custom ... and have that be something that draws the customer in and so
  they know where they belong and where to go".

  **This is not a second copy of `services[]`, and the difference is the
  whole reason it exists.** `services[]` is the four things that get
  *built* (websites, leads, custom software, integrations) and stays the
  single definition of what is for sale. These five are who *arrives*.
  One person buys a website, a quote form and a booking sync and thinks
  of all three as "my rental". So each door below names the services it
  draws on by their real ids, and the service rows further down the page
  are still the one place those are defined.

  **Scheduling and data migration are deliberately not doors**, though
  Meg floated both. Neither is a person: they are steps inside the work
  the five doors already carry, and a sixth header with no audience
  behind it is how an index turns into a table of contents.

  **Three rules hold it honest, and each has been broken on this site
  once already:**

  1. **Every picture is a capture of a system that runs**, from
     `public/shots`. Where the screen is the real app filled with
     invented records rather than a customer's data, `demoData` says so
     on the frame, which is the convention `lib/brightbase.ts` already
     uses for these same captures.
  2. **No number, no outcome and no client name that is not already in
     `lib/content.ts`.** Each `proof` line names builds that exist in
     `work[]` or on a route in this repo.
  3. **"How you get it" is three real steps ending somewhere
     clickable.** The brief for this page says the site has always been
     worst at answering "how do I obtain this", so a door without
     `obtain` is not a door.
*/
import type { ServiceCategory } from "@/lib/content";

export type AudienceShot = {
  src: string;
  alt: string;
  /** The browser-chrome label: a real host, or what the screen is. */
  host: string;
  /** True when it is the real app running on invented records. */
  demoData?: boolean;
};

export type AudienceStep = {
  /** Where this step happens, when it is somewhere a visitor can go. */
  href?: string;
  label: string;
};

export type Audience = {
  id: string;
  /** The small line above the header: who this is. */
  kicker: string;
  /** The big header, read in one sweep at the top of the page. */
  header: string;
  /** One line under it in the index, so five headers are not a menu. */
  recognise: string;
  /** The block's opening sentence. */
  lede: string;
  shot: AudienceShot;
  /** What it does for the reader. Three, never more. */
  gains: string[];
  /** How they get it. Three steps, the last one reachable. */
  obtain: AudienceStep[];
  cta: { href: string; label: string };
  /** The builds behind it, by name, all of them real. */
  proof: string;
  /** Which of the four things for sale this draws on. */
  draws: ServiceCategory[];
  /** A second route through the same door, when there genuinely is one. */
  aside?: { title: string; body: string };
  /** A still from Meg's own work, behind the block. Decoration only. */
  still?: string;
};

export const audiences: Audience[] = [
  {
    id: "service-industries",
    kicker: "Cleaning, trades, childcare, home services",
    header: "Service industries",
    recognise: "Jobs, crews and invoices, run from a phone and a spreadsheet.",
    lede: "Work arrives as a voicemail, a text and a half-filled form, gets quoted by hand in the evening, and reaches the crew in a group chat. One system can take the whole run instead: request, quote, schedule, crew, invoice, paid.",
    shot: {
      src: "/shots/brightbase/schedule.webp",
      alt: "The BrightBase schedule: a day of jobs with crew assigned, capacity, and what needs attention.",
      host: "BrightBase · Schedule",
      demoData: true,
    },
    gains: [
      "A request turns into a quote without an evening of typing.",
      "The crew opens its own day on a phone, with access details and photos.",
      "Recurring visits generate themselves, and invoices chase themselves.",
    ],
    obtain: [
      { label: "Walk the pipeline, screen by screen", href: "/brightbase" },
      { label: "Say what you run on today, and what keeps breaking", href: "#contact" },
      { label: "It gets scoped, built in working pieces, and handed over with the code" },
    ],
    cta: { href: "/brightbase", label: "See it run" },
    proof: "In use every day at The Maine Cleaning Co.",
    draws: ["software", "integrations", "leads"],
    still: "/ocean/cast/anemone.webp",
  },
  {
    id: "admin-crm",
    kicker: "Office managers, admin firms, operations",
    header: "Admin tools & CRMs",
    recognise: "The real record lives in a spreadsheet one person maintains.",
    lede: "A CRM shaped around how a service business actually works, rather than a sales pipeline borrowed from software. Clients, properties, jobs, documents and money in one place, with the fields you use and none of the ones you do not.",
    shot: {
      src: "/shots/brightbase/custom-fields.webp",
      alt: "Settings in BrightBase: custom fields added to client records.",
      host: "BrightBase · Custom fields",
      demoData: true,
    },
    gains: [
      "One place to look, instead of a spreadsheet, a group text and somebody's memory.",
      "Custom fields, saved views and your own documents on the records you keep.",
      "Or the platform you already pay for, set up properly and cleaned out.",
    ],
    /*
      **Twenty CRM, at Meg's ask (Nov 28 2026):** "i should also maybe
      show off my twenty crm as its like enterprise and is forked and i
      made my own changes to it to match a service industry ... kinda
      just a different option".

      It is words rather than a picture, which is a decision and not a
      gap: there is no capture of it in `public/shots`, and the first
      rule on this page is that a picture is a real capture of a real
      system. `founderBio` already records the extension work behind it.

      TODO(Meg): a real screenshot of your fork, and whether the
      repository is public enough to link to. Both and this becomes a
      frame beside the one above rather than a note under it.
    */
    aside: {
      title: "Or Twenty CRM, reshaped",
      body: "Twenty is an open-source CRM built for enterprise sales. The fork here changes it to fit a service business instead, so a team that wants a mature platform underneath can have one without paying per seat for a pipeline it does not use.",
    },
    obtain: [
      { label: "Start from the built one, or from a platform you already have", href: "/brightbase" },
      { label: "Bring the records across: one export, one import, mapped and checked" },
      { label: "Ask for a scoped setup", href: "#contact" },
    ],
    cta: { href: "/services#software", label: "What a custom CRM covers" },
    proof: "BrightBase, built for a cleaning company. The Remote Admin, built for an admin firm.",
    draws: ["software", "integrations"],
  },
  {
    id: "websites-leads",
    kicker: "Anyone whose site only asks a visitor to read",
    header: "Websites & lead gen",
    recognise: "People find the site, then phone instead. Or do not.",
    lede: "A site somebody can hire you from. The quote form, the instant estimate and the booking step are the point of it, so an inquiry can arrive at ten at night already half answered.",
    shot: {
      src: "/shots/nash.webp",
      alt: "The Nash Construction website, with its project portfolio and consultation request.",
      host: "Nash Construction",
    },
    gains: [
      "A visitor who would have called asks for a quote instead.",
      "An instant estimate answers the price question before you do.",
      "Fast on a phone, and yours: the files, the domain and the code.",
    ],
    obtain: [
      { label: "Try the quote calculator and the other free tools", href: "/tools" },
      { label: "Open a demo site and use it the way a customer would", href: "/demo" },
      { label: "Send the site you have now, or the one you do not", href: "#contact" },
    ],
    cta: { href: "/services#websites", label: "What a build includes" },
    proof: "Nash Construction, The Remote Admin, The Maine Cleaning Co.",
    draws: ["websites", "leads"],
    still: "/ocean/cast/light.webp",
  },
  {
    id: "rentals",
    kicker: "Short-term rental hosts & property managers",
    header: "Rentals & properties",
    recognise: "Bookings in one place, cleaners in another, guests texting you.",
    lede: "The booking calendar already knows when the guest leaves. The turnover planner reads it and lays the cleanings out; the welcome book answers the WiFi, the door code and the trash day before anybody asks.",
    shot: {
      src: "/shots/keystone.webp",
      alt: "The Keystone House welcome book, open on the check-in page.",
      host: "mlinx.studio/welcome-book",
    },
    gains: [
      "A month of turnovers built from the calendar you already publish.",
      "Guest questions answered on one link, on their phone.",
      "More than one property, with the cleaner side handled too.",
    ],
    obtain: [
      { label: "Build a turnover schedule now, free, from your calendar link", href: "/turnover" },
      { label: "Look at a finished welcome book", href: "/welcome-book" },
      { label: "Ask about more than one property", href: "#contact" },
    ],
    cta: { href: "/turnover", label: "Plan a month of turnovers" },
    proof: "The Keystone House. Linx, the cleaner marketplace.",
    draws: ["integrations", "websites"],
  },
  {
    id: "custom",
    kicker: "When nothing off the shelf fits",
    header: "Custom",
    recognise: "The thing you need does not exist yet, or it exists wrong.",
    lede: "Two-sided marketplaces, portals, dashboards, internal tools and the awkward integration nobody sells. It gets mapped first, built in pieces you can poke at, and handed over with the database and the keys.",
    shot: {
      src: "/shots/linx.webp",
      alt: "Linx, a marketplace connecting rental owners with independent cleaners.",
      host: "Linx · marketplace",
    },
    gains: [
      "Mapped before it is built, so nothing is a surprise at the end.",
      "It arrives in working pieces, and you steer the whole way.",
      "You own the code, the data and the accounts it runs on.",
    ],
    obtain: [
      { label: "Read how a project runs, start to handover", href: "/about" },
      { label: "Look at what has been built, and what each piece covers", href: "/catalog" },
      { label: "Describe the thing that does not exist yet", href: "#contact" },
    ],
    cta: { href: "/catalog", label: "Everything built so far" },
    proof: "Linx. Instant Estimate. A Jobber to Airtable integration.",
    draws: ["software", "integrations"],
    still: "/ocean/cast/octopus.webp",
  },
];
