import { marketItems, smallProjects } from "@/lib/content";
import { OFFSITE_TOOLS, TOOLS } from "@/lib/tools";
import type { OfferKey } from "@/lib/offer";

/*
  The catalog: everything somebody can use, buy or have built, on one page
  (Meg, Nov 15 2026).

  Her brief, in her words: "they really need to see all of this upfront so
  they can find what they are looking for." Second pass, also hers: cleaner,
  fewer colours, real images, no blank boxes, less scattered.

  So it is organised the way a buyer browses a store: by what they need
  (`categories`), with a real screen on every card. Status ("Ready to buy",
  "Built & running" …) is a quiet label on the card, not the organising
  principle; sorting by how real something is was the maker's view, not
  the buyer's.

  **The honesty rule, per card.** `status` says exactly how real it is:

    try        works on this site right now, free
    buy        a fixed price you can decide on today
    built      running for a real business already; yours is adapted and
               quoted. `proof` links to where it can be seen
    workbench  NOT built yet. Listed so people can say they want it. These
               render as a short text list with no image, never as a card

  **Every image is a real capture**: Meg's live sites, the site's own demos,
  or BrightBase running on its demo dataset (fictional names and addresses,
  see the notes in lib/content.ts). Never a mock-up. If a new item has no
  real screen, it does not get a stand-in; find a real one or leave it on
  the workbench list.

  **Prices have one author.** Anything already in `marketItems` or
  `smallProjects` takes its price from there, so this page cannot disagree
  with /marketplace or /services.

  `connects` lists only services this work is actually wired to in a
  shipped build.
*/

export type CatalogCategory =
  | "websites"
  | "booking"
  | "apps"
  | "rentals"
  | "connect"
  | "ai"
  | "tools";

export type CatalogStatus = "try" | "buy" | "built" | "workbench";

/*
  **What a thing is, as opposed to what shelf it sits on.**

  `categories` answers "what do I need"; `type` answers "what kind of thing
  am I being offered", which is the question a buyer asks second and the one
  the catalog could not previously answer. They are deliberately separate
  fields for `WorkItem.category` / `WorkItem.tier`'s reason: one of them
  sorts by the buyer's need and the other by the shape of the deliverable,
  and collapsing them files a plug-in and a quoted build under one word.

    custom-build    scoped and quoted per business
    plugin          hosted, self-contained, drops into a site somebody has
    marketing-tool  free on this site, used before talking to anybody
    template        a layout somebody starts from

  **`template` has no members today, and that is the data rather than a
  gap.** Every website row here is a quoted build whose proof is one named
  client's live site; nothing is sold as a layout. The value stays in the
  union so the distinction is written down, and `typesPresent()` is what a
  filter reads, so an empty door is never offered. Do not retitle a custom
  build "Template" to populate it: that is a claim the catalog cannot back,
  and it would point "View Template" at a scope conversation.
*/
export type CatalogType = "custom-build" | "plugin" | "marketing-tool" | "template";

/*
  **An industry is only ever quoted, never inferred.**

  A value here means the item's own `name`/`outcome` names that trade, or
  the real client build its `proof` points at is in it. Nothing is derived
  from a category name, and an item that serves any business carries an
  empty array, which is correct data rather than missing data: half the
  catalog is legitimately in that state.

  `professional-services` is earned by `firm-site`, whose proof is
  the-remote-admin.com, "a Southern-NH admin-services business" in
  lib/content.ts. It was added because a shipped client build fit none of
  the other four, which is the only reason to add one.
*/
export type CatalogIndustry =
  | "cleaning"
  | "short-term-rentals"
  | "home-services"
  | "childcare"
  | "professional-services";

export type CatalogLink = { label: string; href: string; external?: boolean };

export type CatalogItem = {
  /**
   * Also the URL slug. `id` is already stable and URL-safe on every row, so
   * there is deliberately no second `slug` field: one identity, one author.
   * `findBySlug` is the only reader that matters.
   */
  id: string;
  name: string;
  /** First entry is where the card lives on the "All" view. */
  categories: CatalogCategory[];
  status: CatalogStatus;
  /** What it does for the person reading, one or two short sentences. */
  outcome: string;
  price: string;
  primary?: CatalogLink;
  proof?: CatalogLink;
  offer: OfferKey;
  connects?: string[];
  /** A real capture. Required for everything except `workbench`. */
  image?: string;
  /** Portrait phone captures sit centred on a plain well instead of cropping. */
  fit?: "contain";
  chips?: CatalogLink[];
  /** What kind of thing this is. See `CatalogType`. */
  type: CatalogType;
  /**
   * The badge wording for `type`, and **absent on `workbench` rows on
   * purpose**: "Plug-in" beside an unbuilt idea reads as a thing that
   * exists, which is the claim `status: "workbench"` is there to deny. A
   * component rendering `item.typeBadge` therefore shows nothing for them
   * without needing to know the rule.
   */
  typeBadge?: string;
  /** Quoted evidence only. Empty means "serves any business". */
  industries: CatalogIndustry[];
  /**
   * Who this is for, in card-sized words. Softer than `industries` where
   * the only evidence is the one client it was built for, because "proven
   * in cleaning" is honest and "for cleaning businesses only" is not.
   */
  bestFitLabel: string;
  /** 10 to 16 words: what it is, carrying no price. */
  oneLineSpec: string;
  /**
   * The one action. "See Demo" only where something opens and works today,
   * "View Kit" for a bundle of deliverables, "Request Scope" otherwise. A
   * `proof` link still renders beside it in its own existing words, so a
   * case study never has to masquerade as a demo.
   */
  ctaLabel: string;
  /**
   * Other rows that genuinely complete this one, by id. Authored rather
   * than derived: `connects` names third-party services (Stripe, Twilio),
   * not catalog ids, so it cannot mechanically produce a pairing. Resolve
   * through `pairedWith`, which drops unbuilt rows and fails loudly on a
   * typo.
   */
  pairedSlugs?: string[];
};

export const categories: { id: CatalogCategory; label: string; blurb: string }[] = [
  { id: "websites", label: "Websites", blurb: "Sites that bring in work, not just describe it." },
  { id: "booking", label: "Quotes & booking", blurb: "From first click to a booked job, without the back-and-forth." },
  { id: "apps", label: "Apps & portals", blurb: "The software a business runs on, for the office, the crew and the customer." },
  { id: "rentals", label: "Rental hosts", blurb: "From a working cleaning company and a working rental." },
  { id: "connect", label: "Integrations & data", blurb: "Your tools talking to each other, and your data where it belongs." },
  { id: "ai", label: "AI", blurb: "AI that drafts and waits for your OK. Nothing goes out on its own." },
  { id: "tools", label: "Free tools", blurb: "Use them right now. No signup." },
];

export const statusLabels: Record<CatalogStatus, { label: string; note: string }> = {
  try: { label: "Free", note: "Works on this site today." },
  buy: { label: "Ready to buy", note: "A fixed price you can decide on today." },
  built: { label: "Built & running", note: "Running for a real business. Yours is adapted and quoted." },
  workbench: { label: "Coming", note: "Not built yet." },
};

function marketPrice(id: string): string {
  const item = marketItems.find((m) => m.id === id);
  if (!item) throw new Error(`catalog: no marketItem "${id}"`);
  return item.price;
}

function projectPrice(offer: (typeof smallProjects)[number]["offer"]): string {
  const p = smallProjects.find((s) => s.offer === offer);
  if (!p) throw new Error(`catalog: no smallProject "${offer}"`);
  return p.price;
}

const S = "/shots/catalog";
const BB = "/shots/brightbase";

export const catalog: CatalogItem[] = [
  // ── Websites ────────────────────────────────────────────────────────────
  {
    id: "service-site",
    type: "custom-build",
    typeBadge: "Custom Build",
    industries: ["cleaning"],
    bestFitLabel: "Cleaning",
    oneLineSpec: "Service site with booking and instant quotes built in, fast on phones, code included",
    ctaLabel: "Request Scope",
    pairedSlugs: ["quote-widget", "booking"],
    name: "Website that brings in work",
    categories: ["websites"],
    status: "built",
    outcome: "Booking and instant quotes built in, fast on a phone, and the code is yours.",
    price: marketPrice("service-site"),
    proof: { label: "See the case study", href: "/work/maine-cleaning-co" },
    offer: "custom",
    image: `${S}/live-maineclean.webp`,
  },
  {
    id: "trades-site",
    type: "custom-build",
    typeBadge: "Custom Build",
    industries: ["home-services"],
    bestFitLabel: "Home Services",
    oneLineSpec: "Service pages, project portfolio and consultation request, built for builders and trades",
    ctaLabel: "See Demo",
    pairedSlugs: ["quote-widget"],
    name: "Contractor & trades website",
    categories: ["websites"],
    status: "built",
    outcome: "Services, a project portfolio and a consultation request, for builders and trades.",
    price: "Quoted to your scope",
    proof: { label: "View the live site", href: "https://www.nashconstructionnh.com", external: true },
    offer: "custom",
    image: `${S}/live-nash.webp`,
  },
  {
    id: "firm-site",
    type: "custom-build",
    typeBadge: "Custom Build",
    industries: ["professional-services"],
    bestFitLabel: "Professional practices",
    oneLineSpec: "Polished site for an admin, bookkeeping or consulting practice that books calls",
    ctaLabel: "Request Scope",
    pairedSlugs: ["booking"],
    name: "Professional services website",
    categories: ["websites"],
    status: "built",
    outcome: "A polished site for an admin, bookkeeping or consulting business that books calls.",
    price: "Quoted to your scope",
    proof: { label: "See the case study", href: "/work/the-remote-admin" },
    offer: "custom",
    image: `${S}/live-remote-admin.webp`,
  },
  {
    id: "brand-kit",
    type: "custom-build",
    typeBadge: "Custom Build",
    industries: ["childcare"],
    bestFitLabel: "Childcare",
    oneLineSpec: "Name, logo, colors, website, printed welcome guide and a month of posts",
    ctaLabel: "View Kit",
    name: "Brand & launch kit",
    categories: ["websites"],
    status: "built",
    outcome: "Name, logo and colors, the website, a printed welcome guide and a month of social posts.",
    price: "Quoted to your scope",
    proof: { label: "View the live site", href: "https://www.lacexplorers.online", external: true },
    offer: "custom",
    image: `${S}/live-arrowhead.webp`,
  },
  {
    id: "site-updates",
    type: "custom-build",
    typeBadge: "Custom Build",
    industries: [],
    bestFitLabel: "Any business",
    oneLineSpec: "One page fixed or one form added, or hosting and edits handled monthly",
    ctaLabel: "Request Scope",
    name: "Website updates & care",
    categories: ["websites"],
    status: "buy",
    outcome: "A page fixed or a form added on the site you have, or hosting and edits handled monthly.",
    price: `${projectPrice("website")} · or $49/mo`,
    offer: "website",
    image: `${S}/live-maineclean-mobile.webp`,
    fit: "contain",
  },
  {
    id: "storefront",
    type: "custom-build",
    typeBadge: "Custom Build",
    industries: [],
    bestFitLabel: "Any business",
    oneLineSpec: "Products with options that change the price, plus a cart and checkout",
    ctaLabel: "See Demo",
    pairedSlugs: ["invoicing"],
    name: "Online store",
    categories: ["websites", "booking"],
    status: "try",
    outcome: "Products with options that change the price, a cart and checkout. Try the demo.",
    price: "Quoted to your scope",
    primary: { label: "Try the demo", href: "/demo/shop" },
    offer: "custom",
    image: `${S}/demo-shop.webp`,
  },

  // ── Quotes & booking ────────────────────────────────────────────────────
  {
    id: "quote-widget",
    type: "plugin",
    typeBadge: "Plug-in",
    industries: [],
    bestFitLabel: "Any service business",
    oneLineSpec: "Visitors price the job themselves on your site, the lead arrives by email",
    ctaLabel: "See Demo",
    pairedSlugs: ["booking", "flows"],
    name: "Instant quote on your site",
    categories: ["booking"],
    status: "buy",
    outcome: "Visitors price the job themselves and you get the lead by email.",
    price: marketPrice("quote-widget"),
    primary: { label: "Try it free", href: "/tools?tool=quote" },
    offer: "quote",
    image: `${S}/quote-tool.webp`,
  },
  {
    id: "booking",
    type: "plugin",
    typeBadge: "Plug-in",
    industries: ["cleaning"],
    bestFitLabel: "Cleaning",
    oneLineSpec: "Customers pick a service and a time that is open, the calendar updates",
    ctaLabel: "See Demo",
    pairedSlugs: ["flows", "recurring"],
    name: "Online booking",
    categories: ["booking"],
    status: "built",
    outcome: "Customers pick a service and a time that is actually open. You get the calendar.",
    price: marketPrice("booking-app"),
    primary: { label: "Try the demo", href: "/demo/studio" },
    proof: { label: "A live one", href: "https://www.maineclean.co/book", external: true },
    offer: "custom",
    image: `${S}/live-book.webp`,
  },
  {
    id: "online-quotes",
    type: "custom-build",
    typeBadge: "Custom Build",
    industries: ["cleaning"],
    bestFitLabel: "Cleaning",
    oneLineSpec: "Quote page they open on a phone, approve, and turn into a booked job",
    ctaLabel: "Request Scope",
    pairedSlugs: ["invoicing"],
    name: "Quotes customers accept online",
    categories: ["booking", "apps"],
    status: "built",
    outcome: "A clean quote page they open on their phone, approve, and turn into a booked job.",
    price: "Quoted to your setup",
    proof: { label: "See it in BrightBase", href: "/brightbase" },
    offer: "custom",
    image: `${BB}/customer-quote.webp`,
    fit: "contain",
  },
  {
    id: "recurring",
    type: "custom-build",
    typeBadge: "Custom Build",
    industries: ["cleaning"],
    bestFitLabel: "Cleaning",
    oneLineSpec: "Weekly and biweekly visits that schedule themselves, change one without breaking the rest",
    ctaLabel: "Request Scope",
    pairedSlugs: ["crew-app"],
    name: "Recurring service scheduling",
    categories: ["booking"],
    status: "built",
    outcome: "Weekly and biweekly visits that schedule themselves. Change one without breaking the rest.",
    price: "Quoted to your setup",
    proof: { label: "See it in BrightBase", href: "/brightbase" },
    offer: "custom",
    image: `${BB}/recurring.webp`,
  },
  {
    id: "flows",
    type: "plugin",
    typeBadge: "Plug-in",
    industries: [],
    bestFitLabel: "Any service business",
    oneLineSpec: "Confirmations, reminders, quote follow-ups and review requests that send themselves on time",
    ctaLabel: "Request Scope",
    pairedSlugs: ["booking"],
    name: "Automatic follow-ups & reminders",
    categories: ["booking", "connect"],
    status: "buy",
    outcome: "Confirmations, reminders, quote follow-ups and review requests that send themselves.",
    price: marketPrice("automation-pack"),
    offer: "integration",
    connects: ["Twilio", "Email"],
    image: `${BB}/quote.webp`,
  },

  // ── Apps & portals ──────────────────────────────────────────────────────
  {
    id: "brightbase",
    type: "custom-build",
    typeBadge: "Custom Build",
    industries: ["cleaning"],
    bestFitLabel: "Cleaning",
    oneLineSpec: "Leads, quotes, scheduling, crew, invoicing and payouts running in one system",
    ctaLabel: "See Demo",
    pairedSlugs: ["customer-portal", "crew-app", "invoicing", "dashboard"],
    name: "Operations app (BrightBase)",
    categories: ["apps"],
    status: "built",
    outcome: "Leads, quotes, scheduling, crew, invoicing and payouts in one system.",
    price: "Book a demo",
    primary: { label: "Look inside", href: "/brightbase" },
    offer: "brightbase",
    connects: ["Stripe", "Twilio", "Google Calendar"],
    image: `${BB}/schedule.webp`,
  },
  {
    id: "customer-portal",
    type: "custom-build",
    typeBadge: "Custom Build",
    industries: ["cleaning"],
    bestFitLabel: "Cleaning",
    oneLineSpec: "Customers see visits, confirm or reschedule, and pay invoices without phoning anybody",
    ctaLabel: "Request Scope",
    pairedSlugs: ["invoicing"],
    name: "Customer portal",
    categories: ["apps"],
    status: "built",
    outcome: "Customers see visits, confirm or reschedule, and pay invoices without calling you.",
    price: "Quoted to your setup",
    proof: { label: "See it in BrightBase", href: "/brightbase" },
    offer: "custom",
    image: `${BB}/customer-portal.webp`,
    fit: "contain",
  },
  {
    id: "crew-app",
    type: "custom-build",
    typeBadge: "Custom Build",
    industries: ["cleaning"],
    bestFitLabel: "Cleaning",
    oneLineSpec: "Today's jobs, door codes, checklists and pay, on the crew's own phone",
    ctaLabel: "Request Scope",
    pairedSlugs: ["recurring"],
    name: "Crew & staff mobile app",
    categories: ["apps"],
    status: "built",
    outcome: "Today's jobs, door codes, checklists and pay on the phone in their pocket.",
    price: "Quoted to your setup",
    proof: { label: "See it in BrightBase", href: "/brightbase" },
    offer: "custom",
    image: `${BB}/crew-my-day.webp`,
    fit: "contain",
  },
  {
    id: "invoicing",
    type: "custom-build",
    typeBadge: "Custom Build",
    industries: [],
    bestFitLabel: "Any business",
    oneLineSpec: "Invoices that send, get paid by card, and show what is overdue",
    ctaLabel: "Request Scope",
    pairedSlugs: ["online-quotes"],
    name: "Invoicing & online payments",
    categories: ["apps", "connect"],
    status: "built",
    outcome: "Invoices that send, get paid by card and show what is overdue at a glance.",
    price: "Quoted to your setup",
    proof: { label: "See it in BrightBase", href: "/brightbase" },
    offer: "custom",
    connects: ["Stripe"],
    image: `${BB}/invoicing.webp`,
  },
  {
    id: "dashboard",
    type: "custom-build",
    typeBadge: "Custom Build",
    industries: [],
    bestFitLabel: "Any business",
    oneLineSpec: "Jobs, revenue and the numbers worth checking each morning, on one screen",
    ctaLabel: "Request Scope",
    pairedSlugs: ["brightbase"],
    name: "Owner dashboard",
    categories: ["apps"],
    status: "built",
    outcome: "Jobs, revenue and the numbers you check every morning, on one screen.",
    price: marketPrice("dashboard-starter"),
    proof: { label: "See it in BrightBase", href: "/brightbase" },
    offer: "custom",
    image: `${BB}/owner-dashboard.webp`,
  },
  {
    id: "parent-portal",
    type: "custom-build",
    typeBadge: "Custom Build",
    industries: ["childcare"],
    bestFitLabel: "Childcare",
    oneLineSpec: "Families sign in by code, a door tablet takes check-ins, staff log attendance",
    ctaLabel: "Request Scope",
    name: "Family portal with QR check-in",
    categories: ["apps"],
    status: "built",
    outcome: "Families sign in with a code, a door tablet takes check-ins, staff run logs and attendance.",
    price: "Quoted to your program",
    proof: { label: "Open the portal", href: "https://www.lacexplorers.online/portal", external: true },
    offer: "custom",
    image: `${S}/live-portal.webp`,
  },
  {
    id: "directory",
    type: "custom-build",
    typeBadge: "Custom Build",
    industries: [],
    bestFitLabel: "Any business",
    oneLineSpec: "Members, vendors or listings, with filters that combine instead of fighting each other",
    ctaLabel: "See Demo",
    name: "Searchable directory",
    categories: ["apps"],
    status: "try",
    outcome: "Members, vendors or listings with filters that combine. Try the demo.",
    price: "Quoted to your scope",
    primary: { label: "Try the demo", href: "/demo/directory" },
    offer: "custom",
    image: `${S}/demo-directory.webp`,
  },
  {
    id: "linx",
    type: "custom-build",
    typeBadge: "Custom Build",
    industries: ["short-term-rentals", "cleaning"],
    bestFitLabel: "Rentals & Cleaning",
    oneLineSpec: "Post a job, vetted pros bid, payment releases once the work is done",
    ctaLabel: "See Demo",
    name: "Job marketplace with payouts",
    categories: ["apps", "rentals"],
    status: "built",
    outcome: "Post a job, vetted pros bid, payment releases when it is done.",
    price: "Quoted to your scope",
    proof: { label: "Open linx", href: "https://linx-production-6edf.up.railway.app", external: true },
    offer: "custom",
    connects: ["Stripe Connect"],
    image: `${S}/live-linx.webp`,
  },

  // ── Rental hosts ────────────────────────────────────────────────────────
  {
    id: "welcome-book",
    type: "plugin",
    typeBadge: "Plug-in",
    industries: ["short-term-rentals"],
    bestFitLabel: "Short-Term Rentals",
    oneLineSpec: "Check-in, WiFi, house manual and local picks on one link and QR code",
    ctaLabel: "See Demo",
    pairedSlugs: ["turnover-planner", "turnover-sync"],
    name: "Digital Welcome Book",
    categories: ["rentals"],
    status: "buy",
    outcome: "Check-in, WiFi, house manual and local picks on one link and a QR code.",
    price: marketPrice("welcome-book"),
    primary: { label: "See what's in it", href: "/welcome-book" },
    proof: { label: "Open a live one", href: "https://keystonestay.maineclean.co", external: true },
    offer: "custom",
    image: `${S}/welcome-book.webp`,
  },
  {
    id: "turnover-planner",
    type: "marketing-tool",
    typeBadge: "Marketing Tool",
    industries: ["short-term-rentals"],
    bestFitLabel: "Short-Term Rentals",
    oneLineSpec: "Paste an Airbnb or Vrbo calendar, see every cleaning with same-day turns flagged",
    ctaLabel: "See Demo",
    pairedSlugs: ["turnover-sync"],
    name: "Airbnb Cleaning Scheduler",
    categories: ["rentals", "tools"],
    status: "try",
    outcome: "Paste your Airbnb or Vrbo calendar and see every cleaning, same-day turns flagged.",
    price: "Free",
    primary: { label: "Use it now", href: "/turnover" },
    offer: "integration",
    image: `${S}/turnover.webp`,
  },
  {
    id: "turnover-sync",
    type: "plugin",
    typeBadge: "Plug-in",
    industries: ["short-term-rentals", "cleaning"],
    bestFitLabel: "Rentals & Cleaning",
    oneLineSpec: "New bookings reach the cleaner's schedule by themselves, with times and door codes",
    ctaLabel: "Request Scope",
    pairedSlugs: ["welcome-book", "recurring"],
    name: "Turnover Sync",
    categories: ["rentals", "connect"],
    status: "built",
    outcome: "New bookings land on your cleaner's schedule by themselves, with times and door codes.",
    price: "Quoted to your setup",
    proof: { label: "See it in BrightBase", href: "/brightbase" },
    offer: "integration",
    connects: ["Airbnb", "Vrbo", "Google Calendar"],
    image: `${BB}/turnovers.webp`,
  },

  // ── Integrations & data ─────────────────────────────────────────────────
  {
    id: "one-integration",
    type: "custom-build",
    typeBadge: "Custom Build",
    industries: [],
    bestFitLabel: "Any business",
    oneLineSpec: "A booking feed into the calendar, or a web form into the CRM",
    ctaLabel: "Request Scope",
    pairedSlugs: ["migration", "crm-setup"],
    name: "Connect two tools",
    categories: ["connect"],
    status: "buy",
    outcome: "A booking feed into your calendar, or a web form into your CRM. No more retyping.",
    price: projectPrice("integration"),
    offer: "integration",
    image: `${BB}/property.webp`,
  },
  {
    id: "migration",
    type: "custom-build",
    typeBadge: "Custom Build",
    industries: [],
    bestFitLabel: "Any business",
    oneLineSpec: "Customers moved out of a spreadsheet or old system, mapped and checked",
    ctaLabel: "Request Scope",
    pairedSlugs: ["crm-setup"],
    name: "Data migration",
    categories: ["connect"],
    status: "buy",
    outcome: "Customers out of a spreadsheet or old system and into the new one, mapped and checked.",
    price: projectPrice("migration"),
    offer: "migration",
    image: `${BB}/custom-fields.webp`,
  },
  {
    id: "crm-setup",
    type: "custom-build",
    typeBadge: "Custom Build",
    industries: [],
    bestFitLabel: "Any business",
    oneLineSpec: "The CRM already paid for, set up to match how the work runs",
    ctaLabel: "Request Scope",
    pairedSlugs: ["one-integration", "flows"],
    name: "CRM setup & cleanup",
    categories: ["connect"],
    status: "buy",
    outcome: "The CRM you pay for, set up to match how you work, with leads landing in one place.",
    price: projectPrice("platform"),
    offer: "platform",
    image: `${BB}/requests.webp`,
  },

  // ── AI ──────────────────────────────────────────────────────────────────
  {
    id: "instant-estimate",
    type: "custom-build",
    typeBadge: "Custom Build",
    industries: ["cleaning"],
    bestFitLabel: "Cleaning",
    oneLineSpec: "Reads a request, drafts the quote and reply, then waits for approval",
    ctaLabel: "Request Scope",
    pairedSlugs: ["quote-widget", "online-quotes"],
    name: "AI quote drafting",
    categories: ["ai", "booking"],
    status: "built",
    outcome: "Reads a request, drafts the quote and reply, and waits for your approval.",
    price: "Quoted to your setup",
    proof: { label: "See it in the work", href: "/#work" },
    offer: "custom",
    connects: ["Anthropic AI"],
    image: `${S}/live-estimate.webp`,
  },
  {
    id: "ai-setup",
    type: "custom-build",
    typeBadge: "Custom Build",
    industries: [],
    bestFitLabel: "Any business",
    oneLineSpec: "Find where AI saves hours, then set it up to draft for approval",
    ctaLabel: "Request Scope",
    pairedSlugs: ["instant-estimate"],
    name: "AI, set up for your business",
    categories: ["ai"],
    status: "buy",
    outcome: "Find where AI saves you hours, then set it up so it drafts and you approve.",
    price: "Free first call",
    offer: "call",
    image: `${BB}/inbox.webp`,
  },

  // ── Free tools ──────────────────────────────────────────────────────────
  {
    id: "free-tools",
    type: "marketing-tool",
    typeBadge: "Marketing Tool",
    industries: [],
    bestFitLabel: "Any business",
    oneLineSpec: "Quotes, invoices, signatures, QR codes, tracked links and a website check",
    ctaLabel: "See Demo",
    pairedSlugs: ["quote-widget"],
    /*
      **No count in the name.** This read "${FREE_TOOL_COUNT} free
      business tools", which was itself a fix: the card had said "8"
      by hand while the page said nine. Meg's instruction on Dec 1
      2026 went further and is the better answer — stop counting.
      A card that names a number is a card a buyer sizes you by, and
      the tools are worth opening whether there are nine or ninety.
      The chips below still come off the same list, so the card
      cannot offer a set the page does not have.
    */
    name: "Free business tools",
    categories: ["tools"],
    status: "try",
    outcome: "Quotes, invoices, signatures, QR codes, tracked links and a website check.",
    price: "Free",
    primary: { label: "Open the tools", href: "/tools" },
    offer: "custom",
    image: `${S}/tools.webp`,
    /*
      And the chips come off the same list. They were a second
      hand-written copy of it, which is how the card came to name eight
      tools and link seven of the nine: the Turnover Planner, the one
      Meg points at first, was missing from both the count and the links.
    */
    chips: [
      ...TOOLS.map((t) => ({ label: t.label, href: `/tools?tool=${t.id}` })),
      ...OFFSITE_TOOLS.map((t) => ({ label: t.label, href: t.href })),
    ],
  },

  // ── Coming next: not built, listed as text only ─────────────────────────
  {
    id: "guest-replies",
    type: "plugin",
    industries: ["short-term-rentals"],
    bestFitLabel: "Short-Term Rentals",
    oneLineSpec: "Answers common guest questions from the house guide, held for approval first",
    ctaLabel: "Request Scope",
    name: "AI guest replies for rentals",
    categories: ["rentals", "ai"],
    status: "workbench",
    outcome: "Answers your guests' common questions from your house guide, with your OK first.",
    price: "",
    offer: "custom",
  },
  {
    id: "direct-booking",
    type: "custom-build",
    industries: ["short-term-rentals"],
    bestFitLabel: "Short-Term Rentals",
    oneLineSpec: "Repeat guests book directly, running alongside the Airbnb and Vrbo listings",
    ctaLabel: "Request Scope",
    name: "Direct booking site for rentals",
    categories: ["rentals", "websites"],
    status: "workbench",
    outcome: "Repeat guests book you directly, alongside Airbnb and Vrbo.",
    price: "",
    offer: "custom",
  },
  {
    id: "meal-planner",
    type: "marketing-tool",
    industries: [],
    bestFitLabel: "Not a business product",
    oneLineSpec: "A week of meals around a family's tastes and budget, as one shopping list",
    ctaLabel: "Request Scope",
    name: "AI meal planner & grocery list",
    categories: ["ai"],
    status: "workbench",
    outcome: "A week of meals around your family's tastes and budget, turned into one shopping list.",
    price: "",
    offer: "custom",
  },
];

/*
  **The type, industry, slug and pairing readers, with one author each.**

  Every page in the /catalog pass asks these rather than filtering
  `catalog` itself, for `countIn`'s reason: a rule re-derived per page is a
  rule that disagrees with itself the week somebody edits one copy.

  `workbench` rows are excluded from every one of these, exactly as
  `countIn` excludes them. They are listed on the page as text so people
  can say they want one; they are not things to filter to, link to, or
  suggest as part of a bundle, and a detail page for a thing that does not
  exist is a page of claims with nothing under it.
*/

/** Everything listed that somebody can actually use, buy or have built. */
export const listedItems: CatalogItem[] = catalog.filter((i) => i.status !== "workbench");

export function byType(type: CatalogType): CatalogItem[] {
  return listedItems.filter((i) => i.type === type);
}

export function byIndustry(industry: CatalogIndustry): CatalogItem[] {
  return listedItems.filter((i) => i.industries.includes(industry));
}

/**
 * The rows that match no industry, which are shown **beside** a filtered
 * list rather than hidden by it. Choosing "Cleaning" must not make the
 * invoicing, dashboard, CRM and free tools work vanish: somebody filtering
 * for their trade is asking what applies to them, and these do.
 */
export function worksForAnyBusiness(): CatalogItem[] {
  return listedItems.filter((i) => i.industries.length === 0);
}

/** Counted from `catalog`, never typed, exactly as `countIn` is. */
export function countInIndustry(industry: CatalogIndustry): number {
  return byIndustry(industry).length;
}

/** Only the types the data actually contains, so no empty door is offered. */
export function typesPresent(): CatalogType[] {
  return (["custom-build", "plugin", "marketing-tool", "template"] as const).filter(
    (t) => byType(t).length > 0,
  );
}

/** Only the industries the data actually contains, same reason. */
export function industriesPresent(): CatalogIndustry[] {
  return (
    [
      "cleaning",
      "short-term-rentals",
      "home-services",
      "childcare",
      "professional-services",
    ] as const
  ).filter((i) => countInIndustry(i) > 0);
}

/**
 * The detail route's lookup. Returns undefined for an unknown slug **and
 * for a `workbench` row**, so /catalog/[slug] 404s on an unbuilt idea
 * instead of publishing a page about it.
 */
export function findBySlug(slug: string): CatalogItem | undefined {
  return listedItems.find((i) => i.id === slug);
}

/**
 * Bundle suggestions for one row. A pairing naming a row that does not
 * exist throws at module load rather than rendering a dead link, which is
 * the one thing `lib/booking.ts` promises there are none of.
 */
export function pairedWith(slug: string): CatalogItem[] {
  const item = catalog.find((i) => i.id === slug);
  if (!item?.pairedSlugs) return [];
  return item.pairedSlugs.map((id) => {
    const match = catalog.find((i) => i.id === id);
    if (!match) throw new Error(`catalog: "${slug}" pairs with unknown "${id}"`);
    return match;
  }).filter((i) => i.status !== "workbench");
}

/*
  **Every visitor-facing string on /catalog, in one place.**

  The page used to hand-write its own headings and its closing pitch while
  reading everything else from here, which is the split that lets a page
  and its data drift apart. Counts are deliberately absent: a number is a
  claim about evidence and is computed from `catalog` at the call site,
  never typed into a sentence.
*/
export const catalogPage = {
  title: { lead: "Websites, apps and tools", trail: "for small businesses." },
  intro: "Pick the shelf that sounds like your business. Every picture is a real screen.",
  live: {
    heading: "Open one right now",
    note: "Free, no signup.",
  },
  /* The map of doors. It is a nav, so it carries a label rather than a
     heading, and the label is the question it answers. */
  browse: {
    label: "What do you need?",
    everything: "Show everything",
    /* On a tile, after the counted number. Singular is unreachable today
       and is still written, because a category emptying to one is a data
       change rather than a code change. */
    unit: (n: number) => (n === 1 ? "thing" : "things"),
  },
  /* In the grouped view a section shows each thing once, under its first
     category; this is the way to the rest of that category. */
  seeAll: (n: number, label: string) => `All ${n} in ${label}`,
  coming: {
    heading: "Coming next",
    body: "Ideas, not finished products. Say you want one and it moves up the list.",
    cta: "I want this",
  },
  ask: {
    heading: "Don't see it?",
    body: "Most of this started as one business asking for one thing. Describe yours and get a written scope within a day.",
    cta: "Describe what you need",
    href: "/?offer=custom#contact",
  },
} as const;

/*
  **One action per thing, and its word is how you get it.**

  Nov 28 2026: Meg took prices off this page ("leave pricing off for now
  till we figure out the set up of the site"), which changed what a card
  is for. With a number on it, a card was a thing to decide about; without
  one, it is a thing to recognise and then act on, so what it owes the
  reader is what it is, who it is for, and the single next step.

  Each row used to carry up to three links — a demo, a proof link and an
  "Ask" — which is how twenty-eight things became seventy links and read as
  a maze. `getAction` is the one that matters, chosen by `status`: a free
  thing opens, and everything else starts a conversation, because that is
  genuinely how it is obtained. Its verb says which. A `proof` link still
  sits beside it where one exists, in its own words, because showing the
  work is the first thing this site does and a page that only asks is a
  page with nothing behind the asking.

  The honest labels in `statusLabels` still sit above it, so nothing
  claims a thing is buyable today that is not.

  Prices stay in the data on purpose. They have one author in
  `marketItems` / `smallProjects` and are rendered elsewhere; this page
  simply stops being one of their readers, which is a display decision
  rather than a deletion.
*/
/*
  **The quiet word beside a name, once the price is gone.**

  `statusLabels.try.label` is "Free", which was true and readable while the
  price sat next to it: "Online store · Quoted to your scope · Free" could
  only mean the demo was free. With the price removed it became "Online
  store — Free", which is a claim that the product costs nothing. Caught by
  looking at the rendered page, not by any check: every test passed and the
  build was clean.

  So /catalog reads availability rather than `statusLabels`. These words say
  what you can do with the thing today and name no money at all, which is
  also what Meg asked this page to stop doing. `statusLabels` keeps its own
  wording for the pages that still show a price beside it.
*/
export const availability: Record<CatalogStatus, string> = {
  try: "Try it now",
  buy: "Ready to buy",
  built: "Built & running",
  workbench: "Coming",
};

export const getAction: Record<CatalogStatus, string> = {
  try: "Open it",
  buy: "Get it",
  built: "Have this built",
  workbench: "I want this",
};

/**
 * How many listed things sit behind one door, counted from `catalog`.
 *
 * `workbench` rows are excluded because they are not things anybody can
 * have yet, and a door promising seven that opens on four unbuilt ideas is
 * the kind of count CLAUDE.md's first rule is about.
 */
export function countIn(id: CatalogCategory): number {
  return catalog.filter((i) => i.status !== "workbench" && i.categories.includes(id)).length;
}

/** Everything a visitor can actually use, buy or have built today. */
export const readyCount = catalog.filter((i) => i.status !== "workbench").length;

/* Legacy ?for= shelf links (homepage, earlier posts) map onto categories. */
export const legacyShelf: Record<string, CatalogCategory> = {
  rentals: "rentals",
  service: "booking",
  family: "apps",
  any: "connect",
};

/*
  The "Open one right now" strip: things that open and work this second.

  These six are listed twice on the page, in the strip and again in their
  own category, and that is on purpose rather than an oversight. The strip
  answers "can I see anything without talking to anybody"; the category
  row answers "what is this and what does it cost". Collapsing them would
  lose one of the two questions.
*/
export const liveDemoIds = [
  "storefront",
  "booking",
  "directory",
  "turnover-planner",
  "welcome-book",
  "linx",
] as const;

/* ── the two filters, and the words on them ─────────────────────────── */

/*
  **What a type and an industry are called on screen, in one place.**

  `typeBadge` on a row is the badge that row carries, and it is absent on
  `workbench` rows for the reason written on the field. A *filter* needs a
  word for the type whether or not any one row spells it out, and it needs
  a plural, so the two cannot be the same string: a control reading
  "Custom Build" over nine things is a label that has lost count.

  `blurb` is what the door promises, not what the type is called twice.
*/
export const typeLabels: Record<CatalogType, { label: string; plural: string; blurb: string }> = {
  "custom-build": {
    label: "Custom Build",
    plural: "Custom Builds",
    blurb: "Scoped and built to what you need.",
  },
  plugin: {
    label: "Plug-in",
    plural: "Plug-ins",
    blurb: "Hosted and self-contained, dropped into a site that exists.",
  },
  "marketing-tool": {
    label: "Marketing Tool",
    plural: "Marketing Tools",
    blurb: "Free to use here, no signup and no sales call.",
  },
  template: {
    label: "Template",
    plural: "Templates",
    blurb: "A layout to start from.",
  },
};

/*
  The industry words. Deliberately the trade rather than a sentence about
  it: this is a filter, and a visitor is matching it against what they
  already call themselves.
*/
export const industryLabels: Record<CatalogIndustry, string> = {
  cleaning: "Cleaning",
  "short-term-rentals": "Short-Term Rentals",
  "home-services": "Home Services",
  childcare: "Childcare",
  "professional-services": "Professional Services",
};

/*
  **Every visitor-facing string the two filters and the detail page need.**

  Same rule as `catalogPage`: a heading typed into a component while its
  neighbours are read from here is how a page and its data drift. No count
  is written into any sentence — the ones that take a number take it as an
  argument and get it from `countIn*` at the call site.
*/
export const catalogBrowse = {
  type: {
    label: "What kind of thing",
    all: "All",
  },
  industry: {
    label: "Built for",
    /* The absence of a filter, not a filter named "every industry". */
    all: "Any industry",
  },
  /*
    The heading over the rows that carry no industry at all, shown
    **beside** a filtered list rather than swallowed by it. See
    `worksForAnyBusiness`: choosing "Cleaning" must not make the
    invoicing, dashboard, CRM and free-tools work vanish, and an item with
    no industries must never wear a chip claiming universal fit.
  */
  anyBusiness: {
    heading: "Works for any business",
    note: "No trade of its own, so it fits yours.",
  },
  /* When a type and an industry together match nothing. Reachable, because
     the two filters are independent and the data is sparse by design. */
  empty: {
    heading: "Nothing matches both of those",
    body: "Widen one of them, or describe what is needed and get a written scope within a day.",
  },
  /* On a card. The word is deliberately not "View": a visitor is being
     offered the detail of one thing, not a second index. */
  detailLabel: "Details",
} as const;

/*
  The detail page's own furniture.

  **It names no price and links to the one page that does.** Meg took
  prices off everything but /pricing (Nov 30 2026), and a detail page is
  exactly where a figure would feel natural and would break that, so the
  pointer is written down here once rather than composed per section.
*/
export const catalogDetail = {
  back: "All of the catalog",
  /*
    **Shown only over `chips`, which are real deep links into the parts of
    the thing** — the eight tools inside the free toolkit, and nothing
    else today. A bill of deliverables is data this catalog does not have,
    and writing one under this heading would be a claim about scope no
    quote has agreed to, so where a row has no chips the section is
    absent rather than filled.

    **And `outcome` is deliberately not printed under it.** Measured
    across all thirty-one rows: `oneLineSpec` and `outcome` say the same
    thing, at a mean similarity of 0.87 and identically on two rows,
    because the spec was written as a trimmed rewrite of the outcome. The
    lede under the title is the spec; printing the outcome again under a
    heading is the same sentence twice with a label on it, which is what
    it looked like on screen.
  */
  includes: "What this includes",
  /*
    **The label on the button that starts a conversation, when the row's
    own `ctaLabel` has gone on the button that opens something.**

    `ctaLabel` is "See Demo" on seven rows, and it means it: the
    classifier's rule is that the words only appear where something opens
    and works today. Put on the link to /contact — which is where the
    first cut of the detail page put it — a button reading "See Demo"
    sent a visitor to a form. Caught by looking at the rendered page, not
    by any check. So `ctaLabel` follows the thing it describes, and the
    ask gets these neutral words instead.
  */
  ask: "Request scope",
  connects: "What it connects to",
  proof: "Where it is running",
  paired: { heading: "Often paired with", note: "Each one does its own job and they fit together." },
  price: {
    label: "Pricing",
    body: "Figures live on one page, so nothing here can disagree with them.",
    cta: "See pricing",
    href: "/pricing",
  },
  /* Where the single action goes. `?item=` is read by the contact form,
     which opens with the thing being looked at already named, so nobody
     retypes what they just read. */
  askHref: (slug: string) => `/contact?item=${encodeURIComponent(slug)}`,
} as const;

/*
  ─────────────────────────────────────────────────────────────────────────
  **Dec 3 2026: /industries/[slug].**

  `/catalog?industry=<slug>` already filtered and already showed
  `worksForAnyBusiness()` beside the quoted rows, so what these pages add
  is the thing a query parameter cannot be: an address. A URL with its own
  title and description, fit for a nav, an ad, a message to one person, or
  a search for "cleaning business website".

  **The copy lives here rather than in the page** for the reason every
  other string does: one author. A page that hand-writes its own headline
  is a second place to change the pitch.

  **Where the evidence is thin, it is thin in the data and the copy should
  say so.** `industries` is quoted and never inferred, so the tagged rows
  today are: cleaning 10, short-term-rentals 6, childcare 2,
  home-services 1 (`trades-site`), professional-services 1 (`firm-site`).
  A summary naming four capabilities for a trade carrying one row is
  describing the universal rows as though they were shipped work in that
  trade. Meg's wording is kept as written, because what has been built for
  whom is hers to state, and the counts are printed on the page so a
  reader can see the shape of it.
*/
export const industryPages = {
  index: {
    title: { lead: "Websites, apps and tools", trail: "by trade." },
    intro:
      "Pick a trade to see what has been built for it. Anything that serves any business is listed on every one.",
  },
  browse: (label: string) => `Browse all ${label.toLowerCase()} things`,
  note: "A thing is listed under a trade only where it was built for one, or where the real client build behind it is in it. Nothing here is sorted by guesswork.",
  anyBusiness: {
    heading: (label: string) => `Also fits ${label.toLowerCase()}`,
    body: "Plug-ins, integrations and free tools built to work across any service business.",
  },
  proven: {
    heading: (label: string) => `Proven in ${label.toLowerCase()}`,
    body: "Shipped builds, plug-ins and tools running in this field today.",
  },
  allCatalog: "All of the catalog",
} as const;

/*
  Per-trade copy, in Meg's words. Em dashes are commas here, per the house
  rule on user-facing copy.
*/
export const industryCopy: Record<
  CatalogIndustry,
  { lead: string; trail: string; summary: string; painPoints: string[] }
> = {
  cleaning: {
    lead: "Built & running",
    trail: "for cleaning companies",
    summary:
      "Websites with instant quotes, online booking, recurring schedules, crew mobile views, and full back-office operations, battle-tested on a working cleaning company.",
    painPoints: [
      "Playing phone tag just to quote a standard or deep clean",
      "Rescheduling one recurring visit and breaking the rest of the series",
      "Crews texting for door codes, checklists, and daily schedules",
    ],
  },
  "short-term-rentals": {
    lead: "Built & running",
    trail: "for short-term rental hosts",
    summary:
      "Digital welcome books, QR guest guides, Airbnb and Vrbo turnover scheduling, and cleaner dispatch, built from a working rental and a working cleaning operation.",
    painPoints: [
      "Answering the same WiFi, lock-code, and house-rule messages every check-in",
      "Copy-pasting checkout dates to cleaners and flagging same-day turns by hand",
      "Coordinating turnovers across multiple properties and cleaners",
    ],
  },
  "home-services": {
    lead: "Built & running",
    trail: "for builders & home services",
    summary:
      "Service pages, filterable project portfolios, instant estimators, and consultation intake built for contractors and trades.",
    painPoints: [
      "Outdated sites that bury project photos or blur residential vs. commercial work",
      "Unqualified quote requests missing job details or service area",
      "Manual follow-ups after sending an estimate",
    ],
  },
  childcare: {
    lead: "Built & running",
    trail: "for childcare & programs",
    summary:
      "Warm enrollment websites, brand and launch kits, QR badge door check-in kiosks, and private family portals for daily logs and attendance.",
    painPoints: [
      "Paper sign-in sheets and clunky legacy childcare software",
      "Parents asking for daily updates and photos across scattered texts",
      "Prospective families bouncing because tuition and daily rhythms are hard to find",
    ],
  },
  "professional-services": {
    lead: "Built & running",
    trail: "for admin & consulting practices",
    summary:
      "Polished service websites, call-booking flows, CRM cleanup, and automated follow-ups for bookkeeping, admin, and advisory firms.",
    painPoints: [
      "Brochure websites that describe services without booking discovery calls",
      "Client leads and onboarding details scattered across email and spreadsheets",
      "Repetitive scheduling and reminder emails eating billable hours",
    ],
  },
};

/*
  ─────────────────────────────────────────────────────────────────────────
  **Dec 3 2026: /builder, and the two numbers it deliberately does not show.**

  A configurator that totals a price is a quote, and a made-up total is a
  number a customer holds you to. Every `price` on every row here is
  "Quoted to your scope" or "Free": there is not one figure in the file,
  because figures live on /pricing so nothing elsewhere can disagree with
  them. No row carries a timeline either. So this builder shows neither,
  and that is the feature rather than a gap: it collects a *shape*, and a
  person prices it.

  **It hands off through the questionnaire's own `mergeDraft`**, which
  fills only empty fields and never overwrites, so a half-finished draft
  survives arriving here from a link. The target is `pages` — "What pages,
  systems, or workflows are involved?" — because that is literally what a
  stack is. Not `features`, whose eight options are fixed website features
  and would need a guessed mapping from catalog rows, and not
  `whatYouDo`, which is about the business rather than the build.
*/
export const builderPage = {
  title: { lead: "Build your stack", trail: "then tell us about the work." },
  intro:
    "Start from something built, or keep the site you have. Pick the pieces that sound right. Nothing here is a quote, and nothing is final.",
  base: {
    heading: "1. What are we building on?",
    body: "A build to start from, or the site you already own.",
    keep: {
      id: "keep-current-site",
      name: "Keep the site I have",
      spec: "Pieces below get wired into the site that is already live",
    },
  },
  pieces: {
    heading: "2. What should it do?",
    body: "Each one does its own job. Pick as many or as few as fit.",
  },
  review: {
    heading: "3. What you picked",
    empty: "Nothing picked yet. Anything chosen above shows up here.",
    pairedNote: "Often paired with what you picked:",
    cta: "Take this to the questionnaire",
    note: "This fills in one answer for you. Every other question is still yours, and nothing is sent until you send it.",
  },
  /* No figures, said out loud rather than left as an absence a visitor
     reads as an oversight. */
  noPrices: {
    heading: "No prices here",
    body: "Figures live on one page so nothing can disagree with them.",
    cta: "See pricing",
    href: "/pricing",
  },
} as const;

/* The ids a /builder selection carries, resolved back to rows. Unknown and
   `workbench` ids are dropped rather than guessed at: a link that has been
   edited by hand, or outlived a renamed row, must not put a thing nobody
   sells into somebody's questionnaire. */
export function stackFromIds(ids: readonly string[]): CatalogItem[] {
  const seen = new Set<string>();
  const out: CatalogItem[] = [];
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    const item = listedItems.find((i) => i.id === id);
    if (item) out.push(item);
  }
  return out;
}

/* The sentence the questionnaire receives. Built here so the page and the
   form cannot word it differently. */
export function stackSentence(ids: readonly string[], keepingCurrentSite: boolean): string {
  const picked = stackFromIds(ids);
  if (!picked.length && !keepingCurrentSite) return "";
  const names = picked.map((i) => i.name);
  const lead = keepingCurrentSite
    ? "Keeping the current site, and adding: "
    : "Picked in the stack builder: ";
  return names.length ? `${lead}${names.join(", ")}.` : "Keeping the current site.";
}
