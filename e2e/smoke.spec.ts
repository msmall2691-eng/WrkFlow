import { test, expect, type Page } from "@playwright/test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/* The router test asserts its counts against the same source the component
   reads, so a literal here cannot drift from the real work list. Static
   rather than a dynamic import(): Playwright transpiles these, and a
   runtime import of a .ts module is not. */
import {
  caseStudies,
  homeCards,
  homeFeature,
  ladder,
  marketItems,
  services,
  smallProjects,
  studioStats,
  work,
} from "../lib/content";
import { turnoverEmailSummary, type Turnover } from "../lib/ical";
import { MAX_SUMMARY_LEN } from "../lib/toolLead";
import { integrations, resolveProof } from "../lib/integrations";
import { CAST } from "../lib/ocean";
import { siteNav } from "../lib/content";
import { industriesPresent, typesPresent } from "../lib/catalog";
import {
  LABELS as HOME_CATEGORY_LABELS,
  V4_SHOTS,
  V4_STILLS,
} from "../components/home/WorkGrid";
import { STUDIO_FILTER_LABELS } from "../components/studio/StudioHome";

/*
  Does every page still render, and does the one form that matters still
  submit? That is the whole brief. Anything more detailed would need
  rewriting every time the copy changes, which is the fastest way to end up
  with a suite nobody trusts.
*/

const PAGES = [
  { path: "/", name: "home" },
  { path: "/about", name: "about" },
  { path: "/tools", name: "tools" },
  // Services and pricing moved off the homepage onto their own page.
  { path: "/services", name: "services" },
  { path: "/catalog", name: "catalog" },
  { path: "/intake", name: "intake" },
  // Added with the case studies: a dynamic route is the easiest thing here
  // to break without noticing, since nothing links to it at build time.
  { path: "/work/maine-cleaning-co", name: "case study" },
  { path: "/brightbase", name: "brightbase" },
];

/*
  **The November homepage, now at a route of its own.**

  The AI Studio design replaced it at `/` on 2026-12-05, which orphaned
  `Scene`, `WorkGrid`, `SiteCheckBand` and `ProductLines` — and the tests
  below guard how those components behave, not which URL renders them. A
  clip that keeps decoding after it leaves the screen is a bug wherever
  it lives, so these follow the components to `/lab/stage-home` rather
  than being deleted because the homepage changed.

  Deleting them instead would have dropped fifteen checks nobody decided
  to stop keeping, which is the failure `seam-check-before-removal`
  exists for. If the components are genuinely retired, these go in that
  change.
*/
const STAGE_HOME = "/lab/stage-home";

for (const { path, name } of PAGES) {

test(`${name} (${path}) renders without erroring`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    const res = await page.goto(path);
    expect(res?.status(), `${path} should return 200`).toBe(200);

    /* `toBeAttached`, not `toBeVisible`: /intake's h1 is sr-only. */
    await expect(page.locator("h1").first()).toBeAttached();
    expect(errors, `${path} threw in the browser`).toEqual([]);
  });
}

test("the contact form submits and confirms", async ({ page }) => {
  /*
    The route is mocked, so this never sends mail or writes a lead — it
    checks the wiring between the form and /api/contact, which is the part
    that can silently rot. The route handler itself is server-side and not
    what a browser test should be exercising.
  */
  let posted: Record<string, string> | null = null;
  await page.route("**/api/contact", async (route) => {
    posted = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true }),
    });
  });

  await page.goto("/");
  await page.locator("#name").fill("Smoke Test");
  await page.locator("#email").fill("smoke@example.com");
  await page.locator("#message").fill("Automated smoke test, please ignore.");
  /* The homepage's own shell labels its submit from `founderCta`, which is
     where that sentence has always lived; /services and /brightbase still
     render the panel shell's "Send it over". Same component, same request. */
  await page.getByRole("button", { name: /talk through your project/i }).click();

  await expect(page.getByRole("heading", { name: "Got it." })).toBeVisible();
  expect(posted).not.toBeNull();
  expect(posted!.name).toBe("Smoke Test");
  expect(posted!.email).toBe("smoke@example.com");
});

test("a failed submit tells the visitor instead of silently dropping it", async ({ page }) => {
  /*
    The lead path is the reason Phase 1 exists, so the failure branch is
    worth a test of its own: a form that swallows an error looks identical
    to one that worked.
  */
  await page.route("**/api/contact", (route) =>
    route.fulfill({
      status: 502,
      contentType: "application/json",
      body: JSON.stringify({ ok: false, error: "Couldn't send right now." }),
    }),
  );

  await page.goto("/");
  await page.locator("#name").fill("Smoke Test");
  await page.locator("#email").fill("smoke@example.com");
  await page.locator("#message").fill("Automated smoke test, please ignore.");
  await page.getByRole("button", { name: /talk through your project/i }).click();

  /* Scoped to the contact section: Next renders its own route announcer
     with role="alert", so an unscoped lookup matches two elements. */
  await expect(page.locator('#contact [role="alert"]')).toContainText(
    "Couldn't send right now.",
  );
});

/*
  Structured data.

  This is the one thing on the site that a human reviewing a page will never
  notice is broken: it is invisible, and the failure mode is silent. A node
  renaming its `@id` leaves every reference to it pointing at nothing, and
  the page still looks perfect. So the test is not "is there markup" but
  "does every reference resolve" — which is the invariant lib/schema.ts
  exists to hold.

  Scoped to in-document resolution on purpose: a bare {"@id": …} is a promise
  that this page's own markup describes that node. Anything a consumer would
  have to fetch over HTTP to make sense of should carry its `@type` inline
  instead, which also takes it out of this check. The first run of this test
  caught exactly that — `mainEntityOfPage` on a work node pointed at a page
  node defined only in that one page's HTML.
*/
test("the structured data graph has no dangling @id references", async ({ page }) => {
  const dangling: string[] = [];
  const defined = new Set<string>();
  const referenced: { id: string; from: string }[] = [];

  for (const path of ["/", "/work/linx"]) {
    await page.goto(path);
    const blocks = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    expect(blocks.length, `${path} should carry structured data`).toBeGreaterThan(0);

    for (const raw of blocks) {
      /* Throws, and fails the test, if we ever emit invalid JSON. */
      const parsed = JSON.parse(raw);
      for (const node of parsed["@graph"] ?? [parsed]) {
        if (node["@id"]) defined.add(node["@id"]);
        /* A bare {"@id": …} is a reference; anything else is a definition. */
        const walk = (v: unknown) => {
          if (!v || typeof v !== "object") return;
          if (Array.isArray(v)) return v.forEach(walk);
          const o = v as Record<string, unknown>;
          if (typeof o["@id"] === "string" && Object.keys(o).length === 1) {
            referenced.push({ id: o["@id"] as string, from: String(node["@type"]) });
            return;
          }
          Object.values(o).forEach(walk);
        };
        for (const [k, v] of Object.entries(node)) if (k !== "@id") walk(v);
      }
    }
  }

  for (const r of referenced)
    if (!defined.has(r.id)) dangling.push(`${r.from} → ${r.id}`);
  expect(dangling, "every @id reference should resolve to a defined node").toEqual([]);
});

test("the portfolio claims a named person who made the work", async ({ page }) => {
  await page.goto("/");
  const raw = await page
    .locator('script[type="application/ld+json"]')
    .first()
    .textContent();
  const graph = JSON.parse(raw ?? "{}")["@graph"] as Record<string, unknown>[];

  /*
    The point of the whole graph. An answer engine asked who built these
    things needs a full name, not "Meg", and each work needs to credit her.
  */
  const person = graph.find((n) => n["@type"] === "Person");
  expect(person?.name, "the Person node should carry her full name").toBe("Megan Small");

  const works = graph.filter(
    (n) => typeof n["@id"] === "string" && (n["@id"] as string).includes("/work/"),
  );
  expect(works.length, "every case study should have a CreativeWork node").toBe(3);
  for (const w of works)
    expect(
      (w.creator as { "@id": string } | undefined)?.["@id"],
      `${w.name} should credit her as creator`,
    ).toBe(person?.["@id"]);
});

/*
  The analytics beacons.

  This exists because the site shipped for months with `<Analytics />`
  mounted, four tracked events wired up, and zero data collected. That
  failure was at the Vercel project level, not in the code, but the code has
  a failure mode that looks exactly the same from the outside: `script-src`
  carries 'strict-dynamic', which makes the browser ignore `'self'`, so a
  same-origin src is NOT what allows these scripts. They are allowed only by
  inheriting trust from the nonce-allowed bundle that appends them. Change
  the CSP, or how Next emits its own scripts, and the beacons stop loading
  while every page still renders perfectly.

  So the assertion is "the browser was willing to fetch them". Locally and
  in CI `/_vercel/*` has no handler and returns HTML, so the scripts cannot
  execute — that is expected and is not what this guards. A CSP block is
  different in kind: it stops the request before it is made and fires a
  securitypolicyviolation naming script-src.
*/
test("the analytics beacons are not blocked by the CSP", async ({ page }) => {
  const attempted: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/_vercel/")) attempted.push(new URL(r.url()).pathname);
  });

  await page.addInitScript(() => {
    (window as unknown as { __cspv: unknown[] }).__cspv = [];
    document.addEventListener("securitypolicyviolation", (e) =>
      (window as unknown as { __cspv: unknown[] }).__cspv.push({
        blocked: e.blockedURI,
        directive: e.violatedDirective,
      }),
    );
  });

  await page.goto("/");
  /* Both components inject on mount, after hydration. */
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.querySelectorAll('script[src*="/_vercel/"]').length,
      ),
    )
    .toBe(2);

  expect(
    attempted.sort(),
    "both beacons should be fetched, not blocked before the request",
  ).toEqual(["/_vercel/insights/script.js", "/_vercel/speed-insights/script.js"]);

  const violations = await page.evaluate(
    () => (window as unknown as { __cspv: { blocked: string; directive: string }[] }).__cspv,
  );
  const scriptBlocks = violations.filter((v) => v.directive.startsWith("script-src"));
  expect(scriptBlocks, "the CSP should not block the analytics beacons").toEqual([]);
});

/*
  Touch target size on the homepage's controls.

  **This was scoped to the hero reel, and the reel no longer exists.** Its
  dots shipped at 6x6 CSS px — a fine-looking dot and a target a quarter of
  the 24px minimum (WCAG 2.5.8). It cost the live homepage its accessibility
  score, and nobody saw it, because a too-small button looks exactly like a
  correctly-sized one: the dot is the same either way. The only signal was a
  Lighthouse run after it was already merged.

  The Nov 15 rebuild deleted the reel, which left the test selecting nothing
  and the lesson guarding nothing. Deleting it with the component would have
  been the tidy move and the wrong one: the rebuild immediately reintroduced
  the same failure in a new place. Eight standalone links on the new page —
  the worked example's three closing links, the four card links under "the
  rest of it", and the live readout's "connect yours" — rendered between 16
  and 23px tall at phone width, which is the only width where it matters.

  So it sweeps the page instead of naming one widget. Measured at 390px,
  because a target is only too small for a thumb.

  Links sitting inside a paragraph are skipped: WCAG 2.5.8 exempts a target
  in a sentence or block of text, and "try the free tools on this site" is
  exactly that. Everything standalone is fair game, and a new section gets
  checked without anybody remembering to add it here.

  The assertion is on the rendered box, not the markup. Restyling a link is
  fine; shrinking what a thumb has to hit is not.
*/
test("the homepage's controls are big enough to hit on a phone", async ({
  browser,
}) => {
  /*
    **A real touch context, not just a narrow window.** This set a 390px
    viewport on the desktop project, where Chromium still reports
    `pointer: fine` — so any thumb-target rule written behind
    `(pointer: coarse)` never applies and the sweep measures the
    unprotected sizes either way. That has already produced a false pass
    in this file once, on /tools, and the fix there is the fix here:
    `hasTouch` is what makes the query match. Asserted below that the
    context really is coarse, because without that guard every
    measurement in this test is about a device nobody has.
  */
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await ctx.newPage();
  await page.goto("/");

  const coarse = await page.evaluate(() => matchMedia("(pointer: coarse)").matches);
  expect(
    coarse,
    "the context must report a coarse pointer or this test proves nothing",
  ).toBe(true);

  /*
    Every section the page owns, found rather than listed.

    This was a hardcoded list of five selectors, directly under a comment
    promising "a new section gets checked without anybody remembering to add
    it here". It did not do that, and the storefront rebuild is what proved
    it: deleting ServiceRouter left the list pointing at a section that no
    longer exists, so the sweep failed on a missing selector instead of
    checking anything, and two brand new sections full of new links went
    unswept. A list that has to be maintained is the thing this test exists
    to not depend on.

    `.stage section` is every band the homepage composes, and `#top` is
    the hero's own section. **It was `.cp section` until the approved
    design landed** (#156): the homepage's wrapper class changed and the
    sweep would have found nothing, which the count assertion below is
    exactly what catches. The shared header and footer stay out of scope on
    purpose: they are not this page's, and sweeping them here would make a
    homepage test fail for a footer reason. That exclusion survives the
    descendant selector because `Footer`, `PanelHeader` and
    `CommandPalette` contain no `<section>` between them, which was
    checked rather than assumed.

    **It was `.cp > section` and the direct child broke the moment the
    page grew a wrapper.** The dive gave the homepage a fixed backdrop and
    a `relative z-10` layer over it, plus a wash around everything below
    the hero, so every band moved two levels down and the sweep found
    *zero* sections. It failed loudly, which is the one good thing here:
    the count assertion above exists for exactly this, and without it the
    sweep would have passed while checking nothing at all. A selector tied
    to depth is a list that has to be maintained wearing a different hat,
    which is the thing this test's own comment says it must not depend on.
  */
  /* `.std` joined the list on Dec 5 2026, when the AI Studio design
     replaced `.stage` at `/`. Exactly the failure this selector's own
     comment above predicted: the sweep found zero sections and said so
     loudly, which is what the count guard below is for. */
  const roots = page.locator(".stage section, .std section, #top");
  const found = await roots.count();
  /*
    **The floor was `> 4` and that was the old page's band count.** The
    homepage replaced on Nov 29 is three bands — the hero, `#work`, and the
    shared `Contact` — where the page it replaced ran nine, so a floor of
    five now fails on arithmetic rather than on anything a thumb could
    find. The floor is kept, at the number this page actually has, because
    its whole job is the one it already did twice: say loudly that the
    sweep found the page, instead of passing while measuring nothing.
  */
  expect(found, "the homepage should have sections to sweep").toBeGreaterThan(2);

  const tooSmall: string[] = [];
  let checked = 0;

  for (let r = 0; r < found; r++) {
    const root = roots.nth(r);
    await root.scrollIntoViewIfNeeded();
    /* Name the section from its own markup, so a failure says where to
       look rather than giving an index into a list that no longer exists. */
    const where = await root.evaluate(
      (el) => el.id || el.getAttribute("aria-labelledby") || el.tagName.toLowerCase(),
    );

    const controls = root.locator("a, button");
    for (let i = 0; i < (await controls.count()); i++) {
      const control = controls.nth(i);
      /* Inline in a sentence: exempt. See the header note. */
      if (await control.evaluate((el) => Boolean(el.closest("p")))) continue;

      const box = await control.boundingBox();
      if (!box) continue; // not rendered at this width
      checked += 1;
      if (box.width < 24 || box.height < 24) {
        const label = (await control.innerText()).trim().replace(/\s+/g, " ").slice(0, 48);
        tooSmall.push(
          `${where} → "${label}": ${Math.round(box.width)}x${Math.round(box.height)}`,
        );
      }
    }
  }

  await ctx.close();

  expect(checked, "the sweep should have found controls to measure").toBeGreaterThan(8);
  expect(tooSmall, "every standalone control should be at least 24x24").toEqual([]);
});

/*
  The lead endpoints are not open relays.

  /api/contact mails Meg and sends an auto-reply to whatever address the
  caller typed. It shipped with no origin check while every other endpoint
  that mails anyone had one, so a script could POST it directly, from
  anywhere, as fast as it liked: her inbox filled with junk inquiries, and
  her domain sent auto-replies to strangers on someone else's say-so.

  The protection is a header check, so nothing on the page shows whether it
  is there, and the form keeps working either way. That is exactly the kind
  of thing that goes missing in a refactor without anyone noticing, which is
  why it is asserted here rather than left to a reviewer to remember.

  A browser always sends Origin on a cross-origin POST, so this is the
  request a bot makes, not one a visitor can make by accident.
*/
test("the lead endpoints refuse requests from outside the site", async ({ request }) => {
  const payload = {
    name: "Spam Bot",
    email: "bot@example.com",
    message: "hello",
    url: "https://example.com",
    to: "someone@example.com",
  };

  for (const path of ["/api/contact", "/api/tool-lead", "/api/questionnaire"]) {
    const noOrigin = await request.post(path, { data: payload });
    expect(noOrigin.status(), `${path} should reject a request with no Origin`).toBe(403);

    const foreign = await request.post(path, {
      data: payload,
      headers: { origin: "https://evil.example" },
    });
    expect(foreign.status(), `${path} should reject a foreign Origin`).toBe(403);
  }
});

/*
  The Turnstile challenge stays inert until it is configured.

  lib/turnstile.ts lets a submission through when TURNSTILE_SECRET_KEY is
  unset, because a half-configured challenge that rejects real visitors is
  worse than the spam it was added for. That default is the whole reason it
  was safe to merge before Meg has the keys, and it is one edit away from
  being lost: make verification required and the live contact form starts
  turning real people away with a 403, silently, on a site with no keys set.

  CI runs without the keys, so that is exactly the state under test here. A
  same-origin submission must fail at mail or storage (502) or succeed, and
  must not be refused as a failed challenge. The widget must also be absent
  from the page, since rendering an unconfigured one would show visitors a
  checkbox that can never be satisfied.
*/
test("the contact form is not gated by an unconfigured Turnstile", async ({ page, request }) => {
  /*
    The origin has to be one the gate accepts, or the 403 under test would be
    the origin check rather than the challenge. Note it cannot be Playwright's
    own baseURL: that is http://127.0.0.1, and isAllowedOrigin lists localhost
    but not the loopback IP, so a request from it is refused. Harmless in
    production, where the origin is the real domain, but worth knowing if a
    future test or a local browser session reaches the site that way.
  */
  const res = await request.post("/api/contact", {
    data: { name: "Real Person", email: "someone@example.com", message: "Hello there." },
    headers: { origin: "https://mlinx.studio" },
  });
  expect(
    res.status(),
    "an allowed-origin submission must not be refused while Turnstile is unconfigured",
  ).not.toBe(403);

  await page.goto("/");
  expect(
    await page.locator(".cf-turnstile").count(),
    "no widget should render without NEXT_PUBLIC_TURNSTILE_SITE_KEY",
  ).toBe(0);
});

/*
  Owner blocks are not stays.

  A platform's iCal export is not a list of reservations, it is a list of
  nights the property is unavailable: a host's own blocked dates and
  preparation time sit in the same feed as real bookings, labelled only by
  their summary. Counting those as stays invents a cleaning on the day a
  block ends, and a block that starts on a checkout day fakes a same-day
  turnaround, which is the one thing the tool exists to flag.

  The feed below is the shape that breaks it: a real stay checking out on the
  14th, an "Airbnb (Not available)" block starting that same day, another
  block, and a second real stay. Two cleanings, no same-day turnaround.
  Before the filter this answered four and one.
*/
test("the turnover planner ignores blocked dates", async ({ request }) => {
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Airbnb Inc//EN",
    "BEGIN:VEVENT", "DTSTART;VALUE=DATE:20270410", "DTEND;VALUE=DATE:20270414", "SUMMARY:Reserved", "END:VEVENT",
    "BEGIN:VEVENT", "DTSTART;VALUE=DATE:20270414", "DTEND;VALUE=DATE:20270418", "SUMMARY:Airbnb (Not available)", "END:VEVENT",
    "BEGIN:VEVENT", "DTSTART;VALUE=DATE:20270422", "DTEND;VALUE=DATE:20270425", "SUMMARY:Blocked", "END:VEVENT",
    "BEGIN:VEVENT", "DTSTART;VALUE=DATE:20270501", "DTEND;VALUE=DATE:20270503", "SUMMARY:Reserved - Dana", "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const res = await request.post("/api/turnover", {
    data: { ics },
    headers: { origin: "https://mlinx.studio" },
  });
  expect(res.status()).toBe(200);
  const data = await res.json();

  expect(data.bookings, "only the two real stays count").toBe(2);
  expect(data.blocked, "the two owner blocks are reported, not hidden").toBe(2);
  expect(data.turnovers.map((t: { date: string }) => t.date)).toEqual([
    "2027-04-14",
    "2027-05-03",
  ]);
  expect(
    data.sameDay,
    "a block starting on a checkout day is not a same-day turnaround",
  ).toBe(0);
});

/*
  The homepage's work section is unique, resolves, and shows real captures.

  **Retargeted for the Nov 29 homepage. The three promises are the same
  three; what moved is where each is asserted.** The page it was last
  rewritten for — a featured project with three cards beside it — is
  gone, replaced by one grid of every project that has a capture
  (`components/home/WorkGrid.tsx`).

  *One: `#work` is unique and lands on the work.* The nav, the footer,
  PanelHeader, every case study's back link and /services all target one
  id. A duplicate renders two perfect-looking sections while every link
  silently resolves to the first, and a renamed id leaves five live
  links that scroll nowhere. Neither shows up in a build or a Lighthouse
  run. Unchanged.

  *Two: no project is argued twice.* The complaint every rebuild of this
  page has answered is the same names appearing in three blocks. The new
  page shows each project once, in one grid, so the rule is still
  asserted as "once, or not at all" against `work` itself rather than
  against a count written here.

  *Three: the work it shows resolves.* This used to read `homeFeature`
  and `homeCards` — an editorial pick of four out of nine, matched on
  title. The new design makes no pick: the grid renders every `work[]`
  item that has a `shot`, so those two constants are no longer what the
  page is built from. (They are still exported and still read by the
  no-WebGL test below, which is why nothing here deletes them.) The
  guard they existed for survives by being pointed at `work[]` itself: a
  project that stops rendering leaves one card fewer and nothing else
  fails — the quiet half, which is always the dangerous one. The count
  is read from the data, and each card is found by the title it should
  carry, so a rename reports its own name.

  **The heading is no longer compared against `homeBands.work.heading`,
  and that is a retarget rather than a loosening.** That band copy
  belongs to the page this one replaced; the new section's h2 is written
  in `app/page.tsx`. Asserting the new literal here would re-create
  exactly the drift the previous comment recorded — a test failing
  because copy it duplicated was edited, which says nothing about
  whether the anchor resolves. What the assertion was for is that the
  anchor lands on *the work* rather than on some other band, so it now
  asserts the two things that make this section the work: the grid and
  the filter row are inside it. Neither can drift with a rewrite, and
  neither is present on the hero.

  **The feature's outcome figures are no longer on this page.** The old
  version asserted the two confirmed results from the `maine-cleaning-co`
  case study and a "read the case study" link, because the design put one
  project in full at the top of the section. There is no feature block
  now, so there is nothing here to assert them on. The promise is not
  dropped — it is asserted where those figures actually live, on the
  case-study page, by "a case study renders its hero, its results and its
  build steps" further down this file. Naming where a promise went is the
  rule in CLAUDE.md for a screen that gets deleted.

  And the captures have to have actually loaded, which is the assertion
  no wording test can make: this section's whole claim is that every
  picture in it is a real business using the thing, and a 404 renders as
  a dark rectangle in a dark card.
*/
test("the work grid is unique, resolves, and shows real captures", async ({
  page,
}) => {
  /* Data first, so a rename fails with its own name rather than with
     "expected 9 cards, found 8" on a page that rendered perfectly. */
  const expected = work.filter((w) => w.shot);
  expect(
    expected.length,
    "the grid is every work item that has a capture; with none there would " +
      "be no section to test and this test would pass by vacuum",
  ).toBeGreaterThan(0);

  await page.goto(STAGE_HOME);

  const anchors = page.locator("#work");
  expect(
    await anchors.count(),
    'exactly one element may carry id="work"',
  ).toBe(1);

  const section = anchors.first();
  /* The anchor lands on the work, asserted on what makes this section the
     work rather than on the sentence above it — see the note above. */
  await expect(
    section.locator(".home-grid"),
    "the anchor should land on the section that holds the grid",
  ).toHaveCount(1);
  await expect(
    section.getByRole("group", { name: /filter the work/i }),
    "and on the filter row, which is the page's one control",
  ).toHaveCount(1);

  /* Every project that has a capture has a card, found by its own name. */
  for (const item of expected)
    await expect(
      section.locator(".home-title", { hasText: item.title }),
      `"${item.title}" has a capture in work[] and should have a card`,
    ).toHaveCount(1);

  /*
    Every capture, scrolled to and then asked whether it loaded. Same
    budget and the same reason as the case study's: a cold
    image-optimization response on a loaded two-core runner is slow, and
    an image that never arrives still fails.
  */
  const shots = section.locator("img");
  const found = await shots.count();
  expect(
    found,
    `the work section should show ${expected.length} captures, one per project`,
  ).toBe(expected.length);
  /*
    **Stepped through the rail rather than scrolled to.** The work
    section is a coverflow as of Dec 1 2026: only a window of cards
    around the active one is rendered, so `scrollIntoViewIfNeeded` on
    the tenth image waits forever for something that is not in the
    layout. Walking the rail is what a visitor does and is the only way
    to put every capture on screen — and the guarantee is unchanged,
    which is the point: all nine still have to load, not just the ones
    that happen to be in view at rest.
  */
  const next = section.getByRole("button", { name: "Next project" });
  for (let i = 0; i < found; i++) {
    const shot = shots.nth(i);
    /* Advance until this card is inside the window. The button
       disables at the end, so a rail that stopped moving cannot spin
       here forever. */
    for (let guard = 0; guard < found + 2; guard++) {
      if (await shot.isVisible()) break;
      if (!(await next.isEnabled())) break;
      await next.click();
      await page.waitForTimeout(120);
    }
    await expect(
      shot,
      `capture ${i + 1} should be reachable by stepping the rail`,
    ).toBeVisible();
    await expect
      .poll(
        () => shot.evaluate((el: HTMLImageElement) => el.naturalWidth),
        { message: `capture ${i + 1} should have loaded`, timeout: 15000 },
      )
      .toBeGreaterThan(0);
  }

  /*
    Nothing argued twice. `textContent` rather than `innerText`, because a
    title inside a clipped or visually hidden element still counts as the
    page saying it; case-insensitive, because the same project is
    legitimately spelled two ways across the repo.
  */
  const text = (
    (await section.evaluate((el) => el.textContent)) ?? ""
  ).toLowerCase();
  for (const item of work) {
    const hits = text.split(item.title.toLowerCase()).length - 1;
    expect(
      hits,
      `"${item.title}" appears ${hits} times in the work section; a project ` +
        "is argued once or not at all",
    ).toBeLessThan(2);
  }
});

/*
  The case-study screenshot stays pinned while the build steps scroll.

  BuildScroller's whole effect is one `position: sticky` screen that holds
  still while four steps move past it. Sticky dies inside a clipped
  ancestor, because the clipped box becomes its scroll container, and this
  repo puts `overflow-hidden` on almost every section wrapper. Both
  BuildScroller's header and the comment above the case-study page say so in
  plain words.

  It happened anyway: the V2 pass wrapped the page in
  `relative overflow-hidden` for the aurora, and the pinned screen started
  scrolling away. Nothing caught it. The page renders, every colour is
  right, there is no console error and no layout shift, and a screenshot of
  the top of the page looks perfect. You only see it by scrolling.

  So the invariant gets a test rather than a third comment: scroll past the
  sticky element and assert it is still near its `top-24` offset.
*/
test("the case study's build screenshot stays pinned while the steps scroll", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/work/maine-cleaning-co");

  const sticky = page.locator(".sticky.top-24").first();
  await expect(sticky, "the case study should render BuildScroller").toBeAttached();

  await sticky.scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);

  /*
    Pinned means it does not move WITH the page, so measure the travel rather
    than the final offset. An absolute "is it near 96px" check is not enough:
    depending on where the scroll lands, a broken sticky can still happen to
    sit near the top, and the first version of this test passed that way with
    the bug present. Travel is the invariant: scroll 900px, and a pinned
    element should barely move while an unpinned one rides the full distance.
  */
  const before = await sticky.evaluate((el) => el.getBoundingClientRect().top);
  await page.evaluate(() => window.scrollBy(0, 900));
  await page.waitForTimeout(300);
  const after = await sticky.evaluate((el) => el.getBoundingClientRect().top);
  const travelled = Math.round(before - after);
  expect(
    travelled,
    `the pinned screen moved ${travelled}px against a 900px scroll; pinned should be near 0 ` +
      "— check for an overflow-hidden ancestor",
  ).toBeLessThan(200);

  /* And name the cause directly, so a failure says what to fix. */
  const clipper = await sticky.evaluate((el) => {
    let n = el.parentElement;
    while (n && n !== document.documentElement) {
      if (getComputedStyle(n).overflow !== "visible") return n.className;
      n = n.parentElement;
    }
    return null;
  });
  expect(clipper, "no ancestor of the sticky screen may clip its overflow").toBeNull();
});

/*
  No "Book a free call" button is a dead end.

  With no NEXT_PUBLIC_BOOKING_URL — which is the live configuration, and what
  the TODO in lib/booking.ts is about — BookCall falls back to an anchor
  instead of a scheduler. That anchor has to land on a form that exists.

  The V2 pass broke this. It put PanelHeader, which carries the header's
  primary call to action, on /tools, /about and /work/[slug], none of which
  render Contact, while the old <Nav> it replaced had always linked to
  `/#contact` with the leading slash. So the button went from reaching the
  homepage form to changing the hash and doing nothing. lib/booking.ts even
  promises "no dead ends either way", which stopped being true.

  Nothing about it looks wrong: the button renders, the styles are right, the
  click is tracked, and the URL changes. Only the visitor notices, by being
  stuck. So the invariant is asserted per route rather than left to whoever
  adds the next page: a call CTA pointing at a bare #contact is only allowed
  on a page that has one.
*/
/* A route joins this list the moment its V2 pass gives it PanelHeader: that
   is the shape this test exists to catch. The retired /marketplace came in with its own
   conversion; /turnover, /welcome-book, /privacy and /terms came in with the
   batch that finished the site. The two legal pages share one shell
   (components/LegalDoc.tsx), so they are one fix and two routes.

   /intake is deliberately NOT here. Its V2 pass gave it the palette and no
   header, so it has no booking CTA to dead-end; see the note at the top of
   app/intake/page.tsx. /lab is not here either: it was left unconverted. */
for (const path of [
  "/",
  "/brightbase",
  "/services",
  "/tools",
  "/about",
  "/catalog",
  "/demo",
  "/turnover",
  "/welcome-book",
  "/privacy",
  "/terms",
  "/work/maine-cleaning-co",
]) {
  test(`${path} has no dead-end booking CTA`, async ({ page }) => {
    await page.goto(path);

    const local = page.locator('a[data-offer="call"][href="#contact"]');
    const count = await local.count();
    if (count > 0) {
      await expect(
        page.locator("#contact"),
        `${path} has ${count} call CTA(s) pointing at an in-page #contact, so it must render one ` +
          '— give PanelHeader bookHref="/?offer=call#contact" on a page without the form',
      ).toHaveCount(1);
    }

    /* And every call CTA must point somewhere, in-page or not. */
    for (const cta of await page.locator('a[data-offer="call"]').all()) {
      const href = await cta.getAttribute("href");
      expect(href, `a call CTA on ${path} has no href`).toBeTruthy();
    }
  });
}

/*
  The demo store.

  Two things are worth a test here and the rest is not.

  The banner is the first one. /demo/shop is a fictional company with
  fictional stock, and the only thing standing between that and a visitor
  believing otherwise is a line of text at the top of the page. CLAUDE.md
  bans invented proof "anywhere, including demos and placeholders", so if a
  refactor ever drops that banner the demo stops being honest. A test is
  cheaper than remembering.

  The cart arithmetic is the second. It is the one piece of real logic in
  the store, it is the thing a prospective client is implicitly being shown
  ("she can build a working cart"), and money bugs are invisible until
  somebody adds a second item.
*/
/*
  Is `pattern` the first thing on the page, ahead of the <h1>?

  Reads rendered text order rather than hunting for the element that matches,
  for two reasons that each broke an earlier version of this. Every one of
  these demos repeats its notice in the footer, so "the element containing
  the text" is ambiguous. And `textContent` matches on ancestors, so the
  first match is the outermost wrapper — which CONTAINS the h1, making a
  compareDocumentPosition check return FOLLOWING and pass even if the banner
  had been moved to the bottom of the page.

  innerText is the order a person reads in and roughly the order a screen
  reader announces, which is the thing being asserted.
*/
async function noticeComesFirst(page: Page, pattern: RegExp) {
  return page.evaluate(
    ({ source, flags }) => {
      const text = document.body.innerText;
      const at = text.search(new RegExp(source, flags));
      const h1 = document.querySelector("h1");
      const h1At = h1 ? text.indexOf(h1.innerText.trim()) : -1;
      return { at, h1At };
    },
    { source: pattern.source, flags: pattern.flags },
  );
}

test("/demo/shop says it is a demo, before anything else", async ({ page }) => {
  await page.goto("/demo/shop");

  const banner = page.getByText(/not a real company/i);
  await expect(banner).toBeVisible();
  await expect(page.getByText(/nothing here takes payment/i)).toBeVisible();

  /* Before the storefront, so a screen reader reaches it first. */
  const { at, h1At } = await noticeComesFirst(page, /not a real company/i);
  expect(at, "the demo notice should appear on the page").toBeGreaterThanOrEqual(0);
  expect(h1At, "the storefront should have a heading to compare against").toBeGreaterThan(-1);
  expect(at, "the demo notice must precede the storefront").toBeLessThan(h1At);
});

test("/demo/shop cart totals a size change and a second copy", async ({ page }) => {
  await page.goto("/demo/shop");

  await page.getByRole("button", { name: /First Light/ }).first().click();
  const sheet = page.getByRole("dialog");

  /* Base size, then the one that adds $42. */
  await expect(sheet.getByText("$28", { exact: true })).toBeVisible();
  await sheet.getByRole("button", { name: '24 × 36"' }).click();
  await expect(sheet.getByText("$70", { exact: true })).toBeVisible();

  await sheet.getByRole("button", { name: "Add to cart" }).click();

  /*
    Read the grand total by its own label rather than by matching a dollar
    string anywhere in the cart. With one line at quantity two the line
    total and the grand total are the same number, so a loose match passes
    while proving nothing about which one it read, and Playwright's strict
    mode rejects it outright for resolving to two elements.
  */
  const cart = page.getByRole("dialog", { name: "Cart" });
  const grandTotal = cart.getByTestId("cart-total");

  await expect(grandTotal).toContainText("$70");

  await cart.getByRole("button", { name: /Add one First Light/ }).click();
  await expect(grandTotal).toContainText("$140");
  /* And the line itself, which is the other half of the arithmetic. */
  await expect(cart.locator("li").filter({ hasText: "First Light" })).toContainText("$140");

  /* And it must say no money changes hands before the button is pressed. */
  await expect(cart.getByText(/nothing is charged/i)).toBeVisible();
});

/*
  The booking demo.

  Same two-things rule as the store above: the honesty banner, and the one
  piece of real logic.

  Here that logic is availability, and it is worth a test for a reason the
  cart is not. A cart that adds up wrong is embarrassing; a booking page
  that double-books puts two people in one room at the same time, and the
  studio finds out from whoever turns up second. The rule is in
  lib/demo-booking.ts and the screen renders what it returns, so a test
  that books a slot and watches its neighbours vanish is testing the rule
  through the glass the visitor is actually looking at.
*/
test("/demo/studio says it is a demo, before anything else", async ({ page }) => {
  await page.goto("/demo/studio");

  await expect(page.getByText(/not a real business/i).first()).toBeVisible();
  await expect(page.getByText(/nothing here books a real appointment/i).first()).toBeVisible();

  const { at, h1At } = await noticeComesFirst(page, /not a real business/i);
  expect(at).toBeGreaterThanOrEqual(0);
  expect(at, "the demo notice must precede the booking form").toBeLessThan(h1At);

  /* Nothing on this page may ask for money. */
  await expect(
    page.locator('input[type="password"], input[autocomplete*="cc-"], input[name*="card" i]'),
  ).toHaveCount(0);
});

test("/demo/studio will not offer a time it has just given away", async ({ page }) => {
  await page.goto("/demo/studio");
  await page.getByTestId("service-signature").click();

  /*
    Pin a practitioner first, and that is not tidiness.

    Left on "anyone available", holding a time books ONE of them and the
    hour stays bookable with the other, which is correct behaviour and makes
    the assertion below false. Replaying this test against the booking
    helpers for every start date in a year, it fails on five of them — the
    first being a studio date of 2027-07-26, where July 27 at 3:00 PM is
    free for both. A calendar-dependent flake that only shows up on 1.4% of
    days is the worst kind: it lands months later, on somebody else's PR.
  */
  await page.getByTestId("who-rk").click();

  /*
    Find a day with enough slots to have neighbours either side. Which day
    that is depends on when the suite runs, so it is searched for rather
    than hardcoded — the demo offers the next seven days from today.
  */
  const days = await page.getByTestId("date-strip").locator("button").all();
  let found = false;
  for (const d of days) {
    await d.click();
    if ((await page.locator("[data-slot]").count()) >= 4) {
      found = true;
      break;
    }
  }
  expect(found, "no day in the next week offered four slots to test with").toBe(true);

  const before = await page
    .locator("[data-slot]")
    .evaluateAll((els) => els.map((e) => Number((e as HTMLElement).dataset.slot)));

  /* The middle one, so there is something to block on both sides. */
  const target = before[Math.floor(before.length / 2)];
  await page.locator(`[data-slot="${target}"]`).click();
  await page.getByTestId("confirm-booking").click();
  await expect(page.getByTestId("booked-panel")).toBeVisible();

  const after = await page
    .locator("[data-slot]")
    .evaluateAll((els) => els.map((e) => Number((e as HTMLElement).dataset.slot)));

  expect(after, "the time just booked is still on offer").not.toContain(target);
  /* The cleanup gap has to take the touching times with it, or the studio
     runs late all day. A 60 minute treatment blocks more than its own hour. */
  expect(
    before.length - after.length,
    "booking should remove the slot AND the ones too close to leave a cleanup gap",
  ).toBeGreaterThan(1);
  /* And nothing may appear out of nowhere. */
  expect(after.filter((s) => !before.includes(s)), "slots appeared after a booking").toEqual([]);
});

/*
  The directory demo.

  The banner again, for the sharpest version of the reason: these entries
  read like real small farms in real Maine towns, so the page saying they
  are invented is the only thing between a visitor and a wrong belief.

  Then the one piece of real logic, which here is that the filters COMBINE.
  A filter set that replaces the previous one instead of narrowing with it
  looks completely normal until somebody ticks two boxes, and the count is
  the only thing that would have told them.
*/
test("/demo/directory says the growers are invented, before anything else", async ({ page }) => {
  await page.goto("/demo/directory");

  await expect(page.getByText(/every grower listed here is invented/i).first()).toBeVisible();

  const { at, h1At } = await noticeComesFirst(page, /every grower listed here is invented/i);
  expect(at).toBeGreaterThanOrEqual(0);
  expect(at, "the demo notice must precede the listings").toBeLessThan(h1At);
});

test("/demo/directory filters narrow together, and an empty result says what to drop", async ({
  page,
}) => {
  await page.goto("/demo/directory");

  const count = page.getByTestId("dir-count");
  const cards = page.getByTestId("dir-results").locator("> li");
  const all = await cards.count();
  expect(all, "the directory should list something to begin with").toBeGreaterThan(5);

  /* One filter narrows, and every surviving card actually carries it. */
  await page.getByTestId("cat-Seafood").click();
  const seafood = await cards.count();
  expect(seafood).toBeLessThan(all);
  await expect(count).toContainText(`${seafood} of ${all}`);
  for (const c of await cards.all())
    await expect(c.locator('[data-cat="Seafood"]')).toHaveCount(1);

  /*
    A second filter narrows FURTHER rather than replacing the first. This is
    the assertion the whole test exists for: a facet UI that swaps filters
    instead of combining them passes every other check on this page.
  */
  await page.getByTestId("town-Friendship").click();
  const both = await cards.count();
  expect(both, "adding a town should narrow the seafood list, not reset it").toBeLessThan(seafood);
  expect(both).toBeGreaterThan(0);

  /* Now ask for something that cannot exist, and expect a way out of it. */
  await page.getByTestId("town-Friendship").click();
  await page.getByTestId("cat-Seafood").click();
  await page.getByTestId("cat-Dairy").click();
  await page.getByTestId("town-Friendship").click();
  await expect(page.getByTestId("dir-empty")).toBeVisible();

  /*
    Dairy in Friendship fails on two counts at once, so the page must offer
    BOTH ways out rather than picking one and sounding certain. That
    ambiguity is why lib/demo-directory.ts returns a list.
  */
  await expect(page.getByTestId("loosen-categories")).toBeVisible();
  await expect(page.getByTestId("loosen-towns")).toBeVisible();

  /* And the way out has to work. */
  await page.getByTestId("loosen-towns").click();
  await expect(page.getByTestId("dir-empty")).toHaveCount(0);
  expect(await cards.count()).toBeGreaterThan(0);
});

/*
  The showcase.

  One test, and it is about the links rather than the look: /demo exists so
  three demos can be presented together, and a card that does not reach its
  demo makes the page worse than not having it.
*/
test("/demo reaches all three demos and says they are invented", async ({ page }) => {
  await page.goto("/demo");

  for (const href of ["/demo/shop", "/demo/studio", "/demo/directory"])
    await expect(page.locator(`a[href="${href}"]`), `${href} should be linked from /demo`).toHaveCount(1);

  await expect(page.getByText(/businesses in them are invented/i)).toBeVisible();

  /* Follow one through, so the link is proven rather than merely present. */
  await page.locator('a[href="/demo/studio"]').click();
  await expect(page).toHaveURL(/\/demo\/studio$/);
  await expect(page.getByTestId("service-signature")).toBeVisible();
});

/*
  The demos are reachable without knowing the URL.

  /demo existed for a day with nothing linking to it, because a sixth nav
  link was Meg's call rather than mine. She made it. This test is what
  stops the link being tidied away again by somebody reading PanelHeader's
  older "five links" note, which is the likeliest way it would disappear.

  Asserted by following it rather than by matching markup: a link that is
  present and wrong is the failure worth catching, and the nav is where
  most people will meet the demos at all.
*/
test("the nav reaches the demos showcase", async ({ page }) => {
  /*
    **Asserted on /services rather than on the homepage, because the
    homepage no longer renders `PanelHeader`.** The approved design
    (#156) gives the homepage its own four-link bar over the hero video;
    the site header with its six links, including this one, is on every
    other route and is untouched. The rule — a showcase nothing links to
    is a showcase nobody opens — is unchanged, and /services is the route
    the homepage's own services rows lead to, so it is the first header a
    visitor meets after leaving the front page.
  */
  await page.goto("/services");

  /*
    **It is a row inside the Examples dropdown now, not a top-level
    item** (Nov 30 2026, the five-item nav). The promise is unchanged and
    is still followed rather than counted: a visitor can reach the demos
    from the header on any page. What changed is that it takes the keypress
    or the click that opens the menu first, and asserting that is the
    point — a dropdown whose rows cannot be opened hides a link exactly as
    thoroughly as deleting it.
  */
  const main = page.getByRole("navigation", { name: "Main" });
  await main.getByRole("button", { name: "Examples" }).click();
  const link = main.getByRole("link", { name: "Demos you can click" });
  await expect(link, "the main nav should offer Demos").toHaveCount(1);

  await link.click();
  await expect(page).toHaveURL(/\/demo$/);
  /* And it lands on the showcase, not on one of the demos. */
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/three demos/i);
});

/*
  The homepage says what things cost, and the prices are the ones their
  own source carries.

  **This replaced the shelf test, which replaced the four-door test.** The
  shelf was the storefront page's whole-catalog price list, keyed on
  `catalog`; the approved design (#156) has no shelf, so the assertions
  about which catalog rows appeared and how the shop owned up to the rest
  went with it. What did not go is the reason any of it existed, which is
  Meg's own first instruction about this page: "hard to see what is for
  sale that's tangible". Measured at the time, the first purchasable
  price was on screen 14.6 of 20.4.

  Three things, each of which can regrow without anything failing to
  build:

  1. **Depth.** The prices arrive within the first few screens at 390px.
     A page whose price list has drifted to screen 14 renders perfectly.
  2. **One source.** Every number is `smallProjects`, which is also what
     the /services ladder renders. A price retyped into a component is
     the drift this repo keeps recording.
  3. **Honesty about the rest.** Four fixed prices are not the whole
     business, so the note under them has to say what is quoted instead
     — and the four promises beside it are `studioStats`, which are M
     Studio's own promises rather than outcomes claimed for anybody.
*/
test("the prices are on their own page, from the one place they live", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  /*
    **This asserted the homepage until Nov 27 2026**, when the Linx Brand
    Plan moved the prices to a route of their own. What it guards did not
    move with them: that the four fixed prices render, that they come
    from `smallProjects` rather than being retyped, that the page says
    what is quoted instead, and that the promises are `studioStats`. Only
    the address changed, so only the address changed here.

    The "how far down" check went with the homepage, because on a page
    whose whole job is the price list it would assert nothing. What
    replaces it is the reachability check below: a price list nobody can
    get to is the failure the old assertion was really about.
  */
  await page.goto("/pricing");

  await expect(
    page.locator("#pricing"),
    "/pricing should still carry the #pricing anchor the rest of the site links",
  ).toHaveCount(1);

  /*
    Scoped to the page, not to `#pricing`. That id belongs to `<Pricing />`,
    which carries the custom build and the Care Plan; the four fixed prices
    are a sibling section reading `smallProjects`. Asked only about
    `#pricing`, this test reported the four as missing when they were on
    the page a few hundred pixels above — and the page is the price list
    now, which is the thing worth asserting.
  */
  const pricing = page.locator("main");

  /* textContent, not innerText: a price inside a clipped element still
     counts as the page carrying it, and innerText drops exactly those. */
  const text = (await pricing.evaluate((el) => el.textContent)) ?? "";

  for (const p of smallProjects) {
    expect(text, `"${p.title}" should be on /pricing`).toContain(p.title);
    expect(text, `"${p.title}" should show its price`).toContain(p.price);
  }

  /* The sentence that says four prices are not everything. */
  expect(
    text.toLowerCase(),
    "the price list should say what is quoted rather than listed",
  ).toContain("quoted to your scope");

  for (const s of studioStats)
    expect(text, `the promise "${s.label}" should render`).toContain(s.value);

  /*
    **And nothing advertises it, which is the inverse of what this
    asserted until Nov 28 2026.** It used to require the homepage to link
    /pricing, on the reasoning that a price list nobody can reach is no
    price list. Meg then said "leave pricing off for now till we figure
    out the set up of the site", so unreachable from the site is the rule
    rather than the failure, and the page is kept only as a URL she sends
    by hand. Everything above this still holds: the prices render, they
    come from `smallProjects`, the page says what is quoted instead.

    Two surfaces, because the page was taken off the nav and left on both
    of these: an anchor a visitor can click, and the sitemap, which is the
    same advertisement made to a crawler.
  */
  await page.goto("/");
  expect(
    await page.locator('a[href="/pricing"]').count(),
    "nothing on the homepage should link /pricing while prices are off the site",
  ).toBe(0);

  const sitemap = await page.request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect(
    await sitemap.text(),
    "/pricing should not be in the sitemap while prices are off the site",
  ).not.toContain("/pricing</loc>");
});

/*
  The ladder on /services resolves, and nothing on sale is orphaned.

  Three separate things this guards, all of which fail silently.

  **One: every id resolves.** `ladder` carries ids rather than retyped
  prices, because /services and /marketplace had already drifted into
  quoting the same business two different ways. The component drops an item
  whose id matches nothing — the alternative is a card with a blank price,
  which reads as a styling bug and sits there for weeks. That means a typo
  or a retired product thins this page in a way nobody would notice, so it
  is asserted here instead.

  **Two: every fixed-price job is placed.** All four `smallProjects` used to
  have a block of their own on /services, which was the only place a visitor
  could learn that a $300 job was on offer at all. That block is gone and
  the ladder carries them beside the problem each one solves. If a future
  edit drops one from `ladder`, it would vanish from the site entirely
  rather than merely move, and the page would still look perfectly fine.

  **Three: the rendered page agrees.** Resolving in Node proves the data is
  sound and says nothing about whether any of it reached the DOM, so the
  ladder is read off the live page too.

  **That third part used to read the prices, and on Nov 28 2026 it stopped
  being able to.** Meg asked for real prices off the site while the shape
  of it is being settled, so /services renders each item's name, sentence
  and destination and not its amount. The claim genuinely moved rather
  than weakening: the titles are what reaches the DOM now, and they are
  the stronger assertion anyway, because two items can share a price and
  no two share a name. What the old version really guarded — that a
  `smallProjects` job dropped from `ladder` vanishes from the site
  silently — is guarded by the title. The free rung is asserted by name
  for the same reason: "Free" was a word from the `price` field and is
  not rendered anywhere any more, so a test looking for it would have
  been testing the price list it no longer shows.
*/
test("every way in on the services ladder resolves to its one source", async ({
  page,
}) => {
  /* Data first: fail with the offending id rather than with "0 prices found". */
  const orphans: string[] = [];
  for (const item of ladder) {
    if (item.market) {
      if (!marketItems.some((m) => m.id === item.market))
        orphans.push(`market "${item.market}"`);
    } else if (item.project) {
      if (!smallProjects.some((p) => p.offer === item.project))
        orphans.push(`project "${item.project}"`);
    } else if (!item.title || !item.price || !item.body) {
      orphans.push(`inline item on "${item.service}" is missing title/price/body`);
    }
  }
  expect(orphans, "every ladder id should resolve to a real product or project").toEqual([]);

  /* Every service the page shows has at least a way in and a way to commission. */
  for (const s of services) {
    const rungs = new Set(ladder.filter((i) => i.service === s.id).map((i) => i.rung));
    expect(rungs.has("build"), `"${s.id}" should offer a full build`).toBe(true);
  }

  /* Every fixed-price job is somewhere on it. */
  for (const p of smallProjects) {
    expect(
      ladder.some((i) => i.project === p.offer),
      `"${p.title}" (${p.price}) should be on the ladder, or it is on sale nowhere`,
    ).toBe(true);
  }

  /* And it actually renders. */
  await page.goto("/services");
  /* textContent, not innerText: a price inside a clipped or visually hidden
     element still counts as the page carrying it, and innerText drops
     exactly those. */
  const text = await page
    .locator("#websites, #leads, #software, #integrations")
    .evaluateAll((els) => els.map((e) => e.textContent ?? "").join(" "));

  for (const p of smallProjects)
    expect(text, `${p.title} should appear on the rendered ladder`).toContain(p.title);

  /* A free tool is the cheapest way in and the easiest thing to lose in a
     tidy-up, so assert one survived to the page rather than only to the
     data. Named, because the word "Free" came off with the prices. */
  const free = ladder.find((i) => i.rung === "try" && i.title);
  expect(
    text,
    `"${free?.title}" is a free way in and should be on the rendered page`,
  ).toContain(free!.title!);

  /* And no amount is on the page at all, which is the rule the prices
     came off under. Asserted on the rendered text rather than on this
     component, because the failure worth catching is a price arriving
     from anywhere on the route. */
  expect(
    await page.locator("main").evaluate((el) => el.textContent ?? ""),
    "no dollar amount should render on /services",
  ).not.toMatch(/\$\s?\d/);
});

/*
  Nothing finished is reachable from nowhere.

  An audit of what a visitor can actually get to found three finished,
  indexable things effectively invisible:

    · /turnover — a working free tool (paste an Airbnb or Vrbo calendar
      export, get the cleaning schedule). Not in the header, not on the
      homepage, not in the footer, not in the command palette, and not in
      the sitemap. Reachable only by typing the URL.
    · /welcome-book — the only page on the site with a price on it — with
      two inbound links in the entire repo.
    · the three demo apps — one hop behind /demo, and never mentioned on
      the homepage at all.

  Every one of those renders perfectly. That is the point: an orphaned page
  looks exactly like a linked one from the inside, so nothing in a build, a
  type check or a Lighthouse run can tell you a visitor will never find it.
  The only way it surfaces is somebody going looking, which is how it was
  found and why it is asserted here.

  Scoped to the homepage rather than "somewhere on the site" deliberately.
  A link buried on a page that is itself unreachable is not reachability,
  and the homepage is the one page every visitor sees.

  **The list is shorter than it was, and that is a decision Meg made by
  choosing this design.** The storefront page linked everything because
  it was a shop; the approved homepage (#156) is six sections and a
  footer, and it links /tools, /catalog, /services,
  /about, the case studies and /privacy. It does not link /turnover,
  /welcome-book or the three demo apps.

  Those five are still in the sitemap, still in ⌘K, and still linked
  from /catalog and /tools, so they are not orphans in the
  sense this test was written for — but they are one hop further away
  than they were, and that is worth saying out loud rather than
  discovering later. What stays asserted is that the paths this design
  *does* promise keep working, because a footer link quietly dropped in a
  tidy-up looks like nothing at all.
*/
test("every finished thing is reachable from the homepage", async ({ page }) => {
  await page.goto("/");

  /* Paths a visitor should be able to click to, without a search box. */
  const MUST_REACH = ["/tools", "/catalog", "/services", "/about"];

  const hrefs = await page
    .locator("a[href]")
    .evaluateAll((els) => els.map((e) => e.getAttribute("href") ?? ""));

  const unreachable = MUST_REACH.filter(
    (path) => !hrefs.some((h) => h === path || h.startsWith(`${path}?`)),
  );

  expect(
    unreachable,
    "these are finished and priced, and a visitor cannot click to them from the homepage",
  ).toEqual([]);
});

/*
  And search engines are told about the indexable ones.

  /turnover was missing from app/sitemap.ts entirely while carrying no
  `noindex` — so the page most likely to be found by a stranger searching
  for exactly what it does was the one page never submitted. The three demos
  are deliberately excluded, because the businesses in them are invented and
  should not rank for somebody trying to buy a print or book a massage;
  asserting their ABSENCE is what stops a well-meaning edit adding them.
*/
/*
  /marketplace was retired on Nov 27 2026 and everything it listed is on
  /catalog. The URL is in a sitemap Google has already read, in whatever
  Meg has sent people, and in the history of anybody who has been there,
  so it redirects rather than 404s.

  **Asserted on where the browser ends up, not on the config.** A
  `redirects()` entry can be present and still not fire — wrong source,
  wrong order, a `basePath` surprise — and the page it points at could
  itself be renamed later. Following it is the only version of this test
  that fails when a visitor would land on a 404.
*/
/*
  The build must not need Google to answer.

  `next/font/google` downloads each family at build time and self-hosts
  the result, which reads as free and is not: it puts fonts.googleapis.com
  on the critical path of every CI run and every deploy. On Nov 27 2026
  that host failed twice in half an hour and took two unrelated pull
  requests red with `Build failed because of webpack errors` — nothing
  wrong with either diff. The five families are files in `app/fonts` now.

  Asserted on the source rather than on a render, because the failure is
  a build that never starts: by the time a page could be measured, the
  thing this guards has already happened or already broken. A greppable
  import is exactly the shape of this regression — somebody adds a sixth
  family the quick way.
*/
test("no font is fetched from Google at build time", () => {
  /*
    An IMPORT, not the string. The first cut matched any occurrence of
    "next/font/google" and failed on `app/layout.tsx` — whose comment
    explains at length that it used to use it and why it stopped. A guard
    that forbids naming the thing it guards against makes the next person
    delete the explanation to get green.
  */
  const IMPORTS_GOOGLE = /(?:from\s*|require\()\s*["']next\/font\/google["']/;
  const roots = ["app", "components", "lib"];
  const offenders: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.tsx?$/.test(entry.name) && IMPORTS_GOOGLE.test(readFileSync(full, "utf8")))
        offenders.push(full);
    }
  };
  for (const r of roots) walk(r);
  expect(
    offenders,
    `${offenders.join(", ")} imports next/font/google, which fetches from ` +
      "Google during the build. Add the woff2 to app/fonts and use next/font/local.",
  ).toEqual([]);
});

test("the site does not change shape when you click", async ({ page }) => {
  /*
    **Every studio route wears one ground and one header, and until now
    nothing said so.** The design system landed on seven routes and left
    the rest on the old panel, which is survivable right up to the moment
    the homepage starts sending people to one: the hero asks a visitor
    which of three things they are, and the middle door, /brightbase, was
    the old design. The most deliberate click on the front page was also
    the one that changed the website.

    Measured against the homepage rather than a literal, because the whole
    point of `.cp-inner` is that the inner pages resolve to the values the
    homepage's `.stage` block declares. A hard-coded `rgb(8, 7, 12)` here
    would pass on the day somebody changes the design's ground and leaves
    the inner pages behind, which is the exact drift this guards.

    **The list is read off `app/`, not typed here.** A literal would cover
    whatever was true the day it was written and say nothing about the next
    page somebody adds, which is precisely how a design pass ends up
    covering most of a site. Every route with a `page.tsx` is checked
    unless it is named below, so adding a page opts it in and leaving one
    out has to be a deliberate line in this file.

    The exceptions, each for a reason rather than for convenience:
    /demo/shop, /demo/directory and /demo/studio are demonstrations of a
    *client's* site and must not wear the studio's chrome; /lab and
    everything under it is scratch, reachable from no nav and existing
    precisely to try grounds and shells that differ; / is the `.stage`
    original every other route is measured against.

    **The lab exemption is a prefix now, and was not.** The set holds
    exact strings while the walk recurses, so the `/lab` entry exempted
    only the index and every preview page under it was swept as though
    it were a real route. That cost nothing while the lab held one page,
    and the first time three candidate designs landed there, CI went red
    on them for being what they were built to be. The intent above was
    already "lab is scratch"; only the match was narrower than the
    sentence.

    /intake is checked for its ground but allowed its own header,
    because it is a questionnaire and a form with six ways out of it is a
    form people leave. See the comment at the top of that page.
  */
  await page.goto("/");
  /*
    **The ground is read off `body`, not off `.stage` (#159), and the
    guard below it is why that mattered.** This used to ask `.stage` for
    its background colour, which was the element painting it. The
    homepage that replaced the old one sets `.stage.home { background:
    transparent }` deliberately: one ambient clip sits behind the whole
    page at `z-index: 0` and carries the ink itself, and a transparent
    `.stage` is what lets it show through. Asked of `.stage` the answer
    is now `rgba(0, 0, 0, 0)`, which is not a colour any inner page can
    equal — so this test would have failed at the guard, and had the
    guard been removed instead, *every* page in the loop below would have
    been compared against nothing and passed whatever it rendered.

    `body:has(.stage)` in `app/globals.css` is the rule that actually
    paints the ground under the homepage, and it does so whether `.stage`
    itself is opaque or transparent, so it is the honest place to ask and
    does not have to be revisited the next time the top layer changes.
    The opacity guard stays for exactly the reason above: a non-answer
    here silently unchecks the whole loop.
  */
  const ground = await page.evaluate(
    () => getComputedStyle(document.body).backgroundColor,
  );
  expect(ground, "the homepage should have an opaque ground to compare against").not.toBe(
    "rgba(0, 0, 0, 0)",
  );

  /*
    **The three `/v4` entries that were here are gone, on the day they
    said they would be.** They exempted three candidate homepages parked
    at routes of their own, and the note beside them promised that when
    one was chosen it would move to `/` and the exemption would go with
    it. B was chosen on Nov 29 2026, so it did. An exemption that
    outlives its reason is how this list stops meaning anything.
  */
  const EXEMPT = new Set(["/", "/demo/shop", "/demo/directory", "/demo/studio"]);
  /** Prefixes whose whole subtree is exempt, not just the index route. */
  const EXEMPT_UNDER = ["/lab"];
  const isExempt = (r: string) =>
    EXEMPT.has(r) || EXEMPT_UNDER.some((p) => r === p || r.startsWith(`${p}/`));
  /** A page of its own, but one the visitor reaches without the site's nav. */
  const NO_SHARED_NAV = new Set(["/intake"]);

  const routes: string[] = [];
  const walkRoutes = (dir: string, prefix: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      /* Dynamic segments need a real id to render, so they are covered by
         their own tests rather than guessed at here. */
      if (entry.name.startsWith("[") || entry.name.startsWith("(")) continue;
      const route = `${prefix}/${entry.name}`;
      if (existsSync(join(dir, entry.name, "page.tsx"))) routes.push(route);
      walkRoutes(join(dir, entry.name), route);
    }
  };
  walkRoutes("app", "");
  expect(routes.length, "found no routes under app/ — the walk is broken").toBeGreaterThan(8);

  const chromed = routes.filter((r) => !isExempt(r) && !NO_SHARED_NAV.has(r));
  for (const route of [...chromed, ...[...NO_SHARED_NAV].filter((r) => routes.includes(r))]) {
    await page.goto(route);
    const got = await page.evaluate(() => {
      const shell = document.querySelector(".cp-inner");
      return {
        shell: Boolean(shell),
        bg: shell ? getComputedStyle(shell).backgroundColor : null,
        /* The design's own bar, by the wordmark only it renders beside a
           page name — counted rather than asserted present, because two
           headers is the failure that put a visitor on a page with two
           navigations disagreeing about where they were. */
        bars: document.querySelectorAll("header").length,
      };
    });
    expect(got.shell, `${route} should carry .cp-inner so its tokens are the homepage's`).toBe(true);
    expect(got.bg, `${route} renders a different ground from the homepage`).toBe(ground);
    expect(got.bars, `${route} should have exactly one header, not ${got.bars}`).toBe(1);
  }

  /* And the shared bar really is on the chromed ones: the count above
     cannot tell one header from another, and /intake proves a page can
     have exactly one that is not this. Every chromed route, not a
     sample — the whole point is that no page is quietly carrying its own
     navigation. */
  for (const route of chromed) {
    await page.goto(route);
    await expect(
      /*
        **"Free tools" rather than "Services", Nov 30 2026**, and a
        button rather than a link since Dec 1 2026.

        The thing this line is for is unchanged: a route wearing its own
        hand-rolled header would not carry the shared nav's items. What
        changed is that there is no plain top-level link left to find.
        The note here used to say Free tools was chosen *because* it was
        one, "rather than Catalog, whose parent is a `<button>`" — and
        then the tools got a menu of their own and this became the
        fourth button. The test failed on /about and said so, which is
        the right outcome for an assertion whose premise expired.
      */
      page.locator("header").getByRole("button", { name: /^Free tools/ }),
      `${route} should carry the site's own nav, not a page-local header`,
    ).toHaveCount(1);
  }
});

test("a busy calendar's emailed schedule still fits what the endpoint accepts", () => {
  /*
    **The endpoint refuses a long summary rather than trimming it**, so an
    over-budget body is not a long email, it is no email: 422 before the
    lead is stored or anything is sent. The first cut of the planner's
    email listed every cleaning, which is 4,251 characters at 120 of them
    against a 4,000 cap — and 120 is a year of three-day stays on one
    property, comfortably inside what /api/turnover parses. It failed for
    exactly the visitors with the most reason to use it.

    Asserted at three sizes rather than one, because this has two ways to
    be wrong and a single large fixture only catches the first: a schedule
    that does not fit, and a short schedule needlessly cut down. The third
    is the boundary either side of the cap.

    The overflow has to be *named*, not dropped — a schedule that silently
    stops at cleaning 97 is worse than one that says 23 more are in the
    attachment, because the visitor cannot tell the difference between a
    short list and a truncated one.
  */
  const made = (n: number, sameDay: boolean): Turnover[] =>
    Array.from({ length: n }, (_, i) => {
      const d = new Date(Date.UTC(2026, 0, 1));
      d.setUTCDate(d.getUTCDate() + i);
      const date = d.toISOString().slice(0, 10);
      const stay = { start: date, end: date, summary: "Reserved", kind: "stay" as const };
      return { date, out: stay, in: sameDay ? stay : undefined, sameDay };
    });

  for (const n of [1, 40, 120, 400]) {
    const body = turnoverEmailSummary(made(n, true), n);
    expect(
      body.length,
      `${n} same-day cleanings produced a ${body.length}-char summary; ` +
        `/api/tool-lead rejects anything over ${MAX_SUMMARY_LEN} with a 422 and sends no email`,
    ).toBeLessThanOrEqual(MAX_SUMMARY_LEN);
    expect(body, `the ${n}-cleaning summary should still name the .ics`).toContain(".ics");
  }

  /* A schedule that fits is listed in full, with nothing held back. */
  const small = turnoverEmailSummary(made(12, false), 12);
  expect(small, "a 12-cleaning schedule has no overflow to report").not.toContain("more, all in");
  expect(
    small.split("\n").filter((l) => /^[A-Z][a-z]{2}, /.test(l)),
    "every one of the 12 should be listed",
  ).toHaveLength(12);

  /* A schedule that does not fit says how many it is holding back, and the
     count is right rather than merely present. */
  const big = turnoverEmailSummary(made(300, true), 300);
  const overflow = big.match(/and (\d+) more, all in the attached \.ics\./);
  expect(overflow, "a 300-cleaning schedule must name what it left out").toBeTruthy();
  const listed = big.split("\n").filter((l) => /^[A-Z][a-z]{2}, /.test(l)).length;
  expect(listed + Number(overflow![1]), "listed + held back should equal the whole schedule").toBe(300);
  expect(listed, "it should list as many as fit, not give up").toBeGreaterThan(50);

  /*
    **And it has to be fast, because the caller reads it during render.**
    The first cut re-joined the whole remaining summary on every step of
    the fitting search, reformatting every surviving date: 93ms at 120
    cleanings, 4.2s at 400, 19s at 800 — a frozen page, at sizes
    /api/turnover parses without complaint. A correctness test cannot see
    that; all three of those produced the right answer eventually.

    Asserted as a wall-clock ceiling rather than a complexity claim, since
    a test cannot read an exponent. One second for 800 is ~20x slack
    against this machine's linear timing and still ~19x under the version
    it replaced, so it does not flake on a slow runner.

    **What it catches is re-formatting, and that is narrower than it
    sounds**, which is worth knowing before trusting it. Checked by
    breaking it both ways: putting `toLocaleDateString` back inside the
    search fails this at 17.3s, while re-joining the text each step but
    keeping the dates formatted once still passes in well under a second.
    So the expensive thing is the date formatting, not the assembling —
    the `fits` arithmetic beside it is an improvement this test would not
    notice losing. That is the honest scope: it guards the one cost that
    actually froze the page.
  */
  const started = Date.now();
  turnoverEmailSummary(made(800, true), 800);
  const took = Date.now() - started;
  expect(
    took,
    `fitting 800 cleanings took ${took}ms. This runs during render, and the ` +
      "quadratic version it replaced took ~19s here. Format each date once and " +
      "fit on accumulated lengths.",
  ).toBeLessThan(1000);
});

test("every control in the free tools is thumb-sized on a phone", async ({ browser }) => {
  /*
    **A CSS rule keyed on a section id stops protecting anything the day
    that section is split, and nothing notices.** `@media (pointer:
    coarse) { #tools button { min-height: 44px } }` was written when one
    section held both the tool directory and the running tool. This
    redesign moved the running tool into `#open`, so the rule quietly
    stopped matching the segmented controls inside it and they went back
    to 28px on a phone. No build, type check or test failed; it is only
    visible to a thumb.

    **It needs a real touch context, not a narrow window.** The first
    version of this just set a 390px viewport, and reported eight
    failures that were not real: a desktop Chromium at phone width still
    reports `pointer: fine`, so the media query never applied and the
    test was measuring the unprotected sizes either way. `hasTouch` is
    what makes the query match, and without it this would have failed
    identically whether the fix was present or not.

    Asserted on rendered boxes rather than on the stylesheet, so it is
    about what a finger can hit rather than which selector happens to be
    written.
  */
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await ctx.newPage();
  await page.goto("/tools");

  /* Guard the guard: if the media query is not actually matching, every
     measurement below is meaningless. */
  const coarse = await page.evaluate(() => matchMedia("(pointer: coarse)").matches);
  expect(coarse, "the context must report a coarse pointer or this test proves nothing").toBe(true);

  const small: string[] = [];
  for (const section of ["#tools", "#open"]) {
    const buttons = page.locator(`${section} button:visible`);
    const n = await buttons.count();
    expect(n, `${section} should have controls to check`).toBeGreaterThan(0);
    for (let i = 0; i < n; i += 1) {
      const b = buttons.nth(i);
      const box = await b.boundingBox();
      if (box && box.height < 44) {
        small.push(`${section} "${(await b.innerText()).trim().slice(0, 24)}" ${Math.round(box.height)}px`);
      }
    }
  }
  await ctx.close();

  expect(
    small,
    `${small.length} control(s) under 44px tall on a phone: ${small.join("; ")}. ` +
      "The coarse-pointer rule in app/globals.css has to cover every section the tools live in.",
  ).toEqual([]);
});

test("tapping the tool that is already open still brings it into view", async ({ page }) => {
  /*
    **The card most likely to be tapped first was the one that did
    nothing.** /tools opens on a tool, and tapping that tool's card calls
    `setTool` with the id already in state. React bails out, nothing
    re-renders, and the scroll effect keyed on `[tool]` never runs. On a
    phone the workbench sits below the rest of the directory, so the
    visitor taps and the page does not move, which reads as broken.

    **The first version of this test could not fail, which is worse than
    not having it.** It scrolled to the top, clicked, and checked the
    page had moved — but Playwright scrolls an element into view before
    clicking it, so the page moved every time whether the handler ran or
    not. It passed happily with the fix deleted.

    So the card is put on screen FIRST, with the workbench still below
    the fold. Playwright then has no scrolling of its own to do, and any
    movement is the handler's. Verified by deleting the fix and watching
    this fail.
  */
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tools");

  const bench = page.locator("#open");
  const openTool = page.locator('#tools button[aria-pressed="true"]').first();
  await expect(openTool, "one tool should be open when the page loads").toHaveCount(1);

  /* The card visible, the workbench not. Playwright will not scroll to
     click something already in view, so the click cannot move the page
     by itself. */
  await openTool.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);

  const cardTop = await openTool.evaluate((el) => el.getBoundingClientRect().top);
  expect(cardTop, "the card should be on screen before the click").toBeGreaterThanOrEqual(0);
  expect(cardTop, "the card should be on screen before the click").toBeLessThan(844);

  const before = await bench.evaluate((el) => el.getBoundingClientRect().top);
  expect(
    before,
    "the workbench should still be below the fold, or this test proves nothing",
  ).toBeGreaterThan(844);

  await openTool.click();
  await page.waitForTimeout(900); // smooth scroll

  const after = await bench.evaluate((el) => el.getBoundingClientRect().top);
  expect(
    after,
    `tapping the already-open tool left the workbench at ${Math.round(after)}px, ` +
      `from ${Math.round(before)}px. Re-selecting the open tool is a no-op in React, ` +
      "so the scroll has to be driven from the click rather than from an effect on [tool].",
  ).toBeLessThan(before - 200);
});

test("every tool that offers to email a result is one the endpoint accepts", () => {
  /*
    **Two authors of one fact, and they had already disagreed.** A component
    posts `tool: "<id>"` to /api/tool-lead; that route keeps its own
    allowlist and answers 422 "Unknown tool." for anything else, which is
    right — the label becomes the subject line, so it may never come from
    the client. What was missing is anything tying the two together. The
    Turnover Planner shipped an email field sending `turnover` while the
    allowlist carried seven other ids, so the button was dead for every
    visitor: no lead stored, no email sent, no failure anywhere a build or
    this suite could see it, because the refusal happens at runtime over
    the network. A review bot found it; nothing here would have.

    Read from source on both sides rather than asserting a list, so adding
    a tool to either one is the only way to keep this green. Scoped to
    files that actually render the two email components, so an unrelated
    `tool="..."` prop elsewhere is not swept in, and literals only —
    `SaveResult` forwards `tool={tool}` to `ToolEmailCapture`, which is the
    same string one frame up rather than a second claim.
  */
  const route = readFileSync(join("app", "api", "tool-lead", "route.ts"), "utf8");
  const block = route.match(/const TOOL_LABELS[^{]*\{([\s\S]*?)\n\};/);
  expect(block, "could not find TOOL_LABELS in app/api/tool-lead/route.ts").toBeTruthy();
  const accepted = new Set(
    [...block![1].matchAll(/^\s*"?([a-z][a-z0-9-]*)"?\s*:/gm)].map((m) => m[1]),
  );
  expect(accepted.size, "TOOL_LABELS parsed as empty — the regex has drifted").toBeGreaterThan(3);

  const offenders: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (!/\.tsx$/.test(entry.name)) continue;
      const src = readFileSync(full, "utf8");
      if (!/<(?:SaveResult|ToolEmailCapture)\b/.test(src)) continue;
      for (const m of src.matchAll(/\btool="([^"]+)"/g)) {
        if (!accepted.has(m[1])) offenders.push(`${full} sends tool="${m[1]}"`);
      }
    }
  };
  walk("components");
  walk("app");

  expect(
    offenders,
    `${offenders.join("; ")} — /api/tool-lead answers 422 "Unknown tool." for it, so ` +
      "that email button is dead. Add the id and its label to TOOL_LABELS in " +
      "app/api/tool-lead/route.ts.",
  ).toEqual([]);
});

test("the retired /marketplace still lands somewhere", async ({ page }) => {
  const res = await page.goto("/marketplace");
  expect(res?.status(), "/marketplace should not answer 404").toBeLessThan(400);
  await expect(page, "/marketplace should land on the catalog").toHaveURL(/\/catalog$/);
  /* And the shelf has to actually be on it: a redirect to an empty page
     is the same loss as a delete, in two hops. */
  await expect(
    page.getByRole("heading", { level: 1 }),
    "the catalog should render its own page, not an empty one",
  ).toBeVisible();
});

test("the sitemap lists the public pages, and not the invented ones", async ({ request }) => {
  const res = await request.get("/sitemap.xml");
  expect(res.status()).toBe(200);
  const xml = await res.text();

  for (const path of ["/turnover", "/welcome-book", "/services", "/tools", "/demo", "/catalog"])
    expect(xml, `${path} should be in the sitemap`).toContain(`${path}</loc>`);

  for (const path of ["/demo/shop", "/demo/studio", "/demo/directory"])
    expect(xml, `${path} is noindex and should stay out of the sitemap`).not.toContain(
      `${path}</loc>`,
    );
});

/*
  Every integration shown is one somebody is already running.

  This section is the easiest thing on the site to fake. A grid of familiar
  logos reads as proof and costs nothing to type, and the first rule in
  CLAUDE.md is that proof is never invented. So the list is not trusted:
  each entry cites the exact record elsewhere in the repo that backs it,
  either a chip in a project's own `stack` or an entry in
  `brightbase.integrations`, and this resolves every one of them.

  It asks `resolveProof` rather than re-deriving what counts as backed.
  A second copy of that rule here would agree with the first until the day
  it did not, which is the failure the single-author convention in this
  repo exists to prevent.

  **The rendered half of this test is gone and the data half is not.**
  `WhatConnects` was the homepage's integration wall (`#connects`), and
  the approved design (#156) has no such section, so the assertions that
  every tool name and every project name reached that page went with the
  section. The rule they served — a grid of familiar logos is the
  cheapest lie on a portfolio — lives in the data, which is where it was
  always enforced: `lib/integrations.ts` is still read by the pages that
  show it, and an entry citing a project that does not back it still
  fails here, by name.

  Verified by breaking it: an integration with an invented source fails
  naming the integration and the source.
*/
test("every integration shown is running in a named project", async () => {
  /* Data first, so a bad entry fails with its own name rather than with
     "0 tiles found" on a page that rendered perfectly. */
  const unbacked: string[] = [];
  for (const i of integrations) {
    if (i.proof.length === 0) {
      unbacked.push(`"${i.name}" cites nothing`);
      continue;
    }
    for (const p of i.proof) {
      if (!resolveProof(p))
        unbacked.push(`"${i.name}" cites "${p.source}" in "${p.project}", which does not back it`);
    }
  }
  expect(
    unbacked,
    "every integration should trace to a real record on a real project",
  ).toEqual([]);

  /* And every one of them names the project it runs in, which is the
     whole point: a tool name on its own is the wall of logos this test
     exists to refuse. */
  for (const i of integrations)
    for (const p of i.proof)
      expect(
        resolveProof(p)?.title,
        `"${i.name}" should name the project it runs in`,
      ).toBeTruthy();
});

/*
  Every picture on the homepage is a real capture of something real.

  **Seven heroes have now been built on this page and this is the promise
  that outlived all of them.** The CSS blueprint went, the storefront and
  engine went, the editorial masthead went, the drag wall went, the film
  strip went, the globes went, the reel went, and now the featured
  project with three cards beside it has gone too (Nov 29). What Meg has
  been pointing at the whole way is work she actually shipped, shown as
  itself, so the test has always lived on the evidence rather than on
  whichever component was drawing it.

  **It also refuses the thing a mockup would do here.** The LINX spec
  this site keeps being compared to ships four invented clients with
  invented results — Kettering Audio at +212% preorders, Brightwater
  Optics at 38,400 sign-ups. This asserts the opposite: every picture the
  page draws belongs to a real project in `work[]`, and the file is on
  disk.

  **Retargeted twice over for the new grid, and both ways it got
  stronger rather than weaker.**

  First, the set. It used to walk `homeFeature` + `homeCards` — four
  titles picked by hand — and assert four. `components/home/WorkGrid.tsx`
  makes no pick: it renders every `work[]` item that has a `shot`, so the
  set is read from the data and the count is whatever the data says. Nine
  today; a tenth project arrives covered without anybody editing this.

  Second, the file. The old version compared each `<img src>` against
  `work[].shot` (or the case study's hero), which is no longer the path
  the page draws: the six live sites were re-shot for this design and the
  three without a public URL were hand-cropped, all under `/shots/v4/`,
  and `WorkGrid` owns that mapping. Asserting the old paths would have
  been asserting a filename the page has no reason to use. So the tie
  from picture to project is made the way the page itself makes it — the
  alt text names the project — and then *every* asset that card can serve
  is required to be a real file under `/shots/`. That now includes the
  `<source srcSet>` branches, the tall pan strips a desktop visitor
  actually sees, which the old version could not see at all because it
  only read `img[src]`. A strip that 404s used to be invisible to this
  file.

  Why on-disk rather than only "it rendered": a capture can resolve
  through the dev server and still be absent from the repo, and a picture
  that exists only on somebody's machine is not evidence of anything.
  Whether it painted is the work-section test above.
*/
/*
  **⌘K's Home command has to land somewhere**, and this is the second
  homepage to drop the anchor it targets. `CommandPalette` runs
  `scrollToId("top")` and falls back to `/#top`, which matches nothing
  either, so with no `id="top"` the command silently does nothing.

  Asserted on the **scroll position** rather than on the element's
  presence, because an `id` that exists on something zero pixels from
  the wrong place would pass an attribute check and strand the visitor
  exactly as before.
*/
test("the launcher's Home command returns a scrolled visitor to the top", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  await page.mouse.wheel(0, 4000);
  await page.waitForTimeout(400);
  expect(
    await page.evaluate(() => window.scrollY),
    "the test needs to actually be scrolled down for this to mean anything",
  ).toBeGreaterThan(1200);

  await page.keyboard.press("ControlOrMeta+k");
  await expect(page.getByRole("dialog")).toBeVisible();
  /* The palette's items are plain buttons rather than listbox options,
     so they are found the way a visitor finds them: by their label. */
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Home", exact: true })
    .first()
    .click();

  await expect
    .poll(() => page.evaluate(() => window.scrollY), {
      message: "choosing Home should take the visitor back to the top",
      timeout: 5000,
    })
    .toBeLessThan(200);
});

/*
  **"Send this as a brief" has to send the brief.**

  The control used to be a bare `href="#contact"`: it scrolled to the
  form and dropped everything the visitor had picked, so they met an
  empty box under a label promising the opposite. A label that claims
  something the control does not do is an invented claim one surface
  over, which is the first rule on this page.

  Asserted on what reaches the textarea, because that is the thing the
  visitor would otherwise have to retype.
*/
test("the scope builder hands what was picked to the contact form", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  const sb = page.locator("#scope");
  await sb.scrollIntoViewIfNeeded();

  /* Pick the first fixed-price item and read back the exact words the
     panel shows for it, so the test never writes its own price. */
  const first = sb.locator(".sb-pick .sb-opts button").first();
  const title = (await first.locator("span").first().innerText()).trim();
  const price = (await first.locator("em").first().innerText()).trim();
  await first.click();
  await expect(first).toHaveAttribute("aria-pressed", "true");

  await sb.getByRole("link", { name: /send this as a brief/i }).click();

  const box = page.locator("#contact textarea").first();
  await expect(box, "the contact box should be on the homepage").toBeVisible();
  await expect
    .poll(() => box.inputValue(), {
      message: "the brief should arrive carrying what was selected",
      timeout: 5000,
    })
    .toContain(title);
  expect(
    await box.inputValue(),
    "and the price the panel showed, so the two cannot disagree",
  ).toContain(price);
});

/*
  **A card that is turned away must not still be tabbable**, which is the
  half `aria-hidden` does not cover.

  `FlipCard` stacks both faces in one grid cell and turns the back one
  away with `backface-visibility: hidden`. It is invisible and it was
  still in the tab order, so a keyboard visitor crossing the product grid
  hit a "Back" button and a "View specs" link on every closed card, with
  nothing on screen to explain either. `aria-hidden` removes a node from
  the accessibility tree and does nothing to focus; worse, `aria-hidden`
  around focusable children is invalid on its own terms.

  Asserted by **tabbing**, not by reading the attribute, for this file's
  standing reason: `inert` is what the markup says and the tab order is
  what a visitor gets. A browser that ignored `inert` would pass an
  attribute check and fail this.
*/
test("a closed flip card has nothing behind it to tab into", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  const cards = page.locator("#products .card.flip");
  const n = await cards.count();
  expect(
    n,
    "the product grid should carry flip cards; with none this asserts nothing",
  ).toBeGreaterThan(0);

  /* Every control the browser will actually stop on, in order. */
  const reachable = await page.evaluate(() => {
    const out: string[] = [];
    document
      .querySelectorAll<HTMLElement>("#products button, #products a[href]")
      .forEach((el) => {
        if (el.tabIndex < 0) return;
        /* `inert` is inherited, so ask the closest ancestor that sets it. */
        if (el.closest("[inert]")) return;
        out.push((el.textContent ?? "").trim());
      });
    return out;
  });

  expect(
    reachable.filter((t) => t === "Back"),
    'a closed card\'s hidden "Back" button is still reachable by keyboard',
  ).toEqual([]);

  /* And the affordance that *is* visible has to still be reachable, so
     this cannot be passed by making the whole grid inert. */
  expect(
    reachable.filter((t) => t === "See the real thing").length,
    "the visible flip buttons must still be tabbable",
  ).toBe(n);
});

/*
  **⌘K on the homepage.** `CommandPalette` is mounted per route rather
  than in the layout, so a homepage replacement takes the shortcut off
  `/` while every other route keeps it, and nothing on the page
  advertises it, so the loss is silent. Asserted by pressing the keys and
  looking for the dialog rather than for the component.
*/
test("each homepage section arrives as it comes into view", async ({ page }) => {
  // Asserted on the screen rather than on the code, which is the rule
  // CLAUDE.md records after the drift canvas shipped twice as an
  // animation nobody could see: the instrumentation said it worked both
  // times. So this reads the rendered opacity of a section that starts
  // below the fold, checks it is genuinely hidden there, scrolls to it,
  // and checks it ended up visible.
  await page.goto("/");

  const later = page.locator("#services");
  const opacity = () =>
    later.evaluate((el) => Number(getComputedStyle(el).opacity));

  // Before it is reached: hidden. A reveal that is already finished at
  // scroll 0 is the "measures as working, reads as nothing" failure.
  await expect(later).toBeAttached();
  expect(
    await opacity(),
    "a section far below the fold should not be painted yet",
  ).toBeLessThan(0.5);

  await later.scrollIntoViewIfNeeded();
  // It arrives, rather than merely being in the DOM.
  await expect
    .poll(opacity, { message: "the section should fade in once it is on screen" })
    .toBeGreaterThan(0.95);

  // And it stays: `once: true`, so scrolling back up the page must not
  // put it back to hidden and make ordinary scrolling flicker.
  await page.evaluate(() => window.scrollTo(0, 0));
  await later.scrollIntoViewIfNeeded();
  expect(await opacity()).toBeGreaterThan(0.95);
});

test("without animation every homepage section is simply there", async ({ page }) => {
  // The failure this guards is specific and silent: `initial={{ opacity:
  // 0 }}` with animation switched off is a blank page for the one
  // visitor who cannot have motion. Under `reduce` the component renders
  // the plain tag, so there is no transform and no opacity at all.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");

  for (const id of ["products", "scope", "work", "services"]) {
    const sec = page.locator(`#${id}`);
    const seen = await sec.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { opacity: Number(cs.opacity), transform: cs.transform };
    });
    expect(seen.opacity, `#${id} should be fully painted under reduce`).toBe(1);
    expect(
      ["none", "matrix(1, 0, 0, 1, 0, 0)"],
      `#${id} should carry no transform under reduce`,
    ).toContain(seen.transform);
  }
});

test("a card's picture drifts inside its frame as it crosses the screen", async ({ page }) => {
  // On the screen, not in the code. The specific thing that could be
  // wrong here and look right: the layer moving while the frame does
  // not clip it, so the picture hangs out of the card. So this reads
  // the layer's own translate and the frame's box, and asserts the
  // layer stays taller than the frame it moves inside.
  await page.goto("/");
  const frame = page.locator("#work .card-art").first();
  const layer = frame.locator(".card-art-layer");
  await frame.scrollIntoViewIfNeeded();

  const shift = () =>
    layer.evaluate((el) => {
      const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
      return m.m42;
    });

  /* Driven to two positions worked out from the card itself, rather
     than a `scrollBy` of some number of pixels. That version failed
     once in a full run and passed alone, which is not a flake: a
     relative scroll does nothing when the card already sits at the
     bottom of the scroll range, and how far down the page `#work`
     starts changes every time a section is added above it. A test
     whose result depends on the page's total height is a test about
     the runner's window, which is the lesson the scene clips already
     taught this file. */
  const place = async (fraction: number) => {
    await page.evaluate(
      ([sel, f]) => {
        const el = document.querySelector(sel as string)!;
        const top = el.getBoundingClientRect().top + window.scrollY;
        window.scrollTo(0, Math.max(0, top - window.innerHeight * (f as number)));
      },
      ["#work .card-art", fraction],
    );
  };

  /* Card low on the screen, then high on it: both are inside the
     crossing the parallax is mapped to, whatever the page height. */
  await place(0.9);
  const low = await shift();
  await place(0.1);
  await expect
    .poll(async () => Math.abs((await shift()) - low), {
      message: "the picture should move as the card crosses the screen",
    })
    .toBeGreaterThan(1);

  // Subtle, per the ask: a few pixels inside a 4:3 frame, never a
  // picture sliding across the card.
  expect(Math.abs(await shift()), "the drift should stay subtle").toBeLessThan(40);

  // And the overhang always covers the frame, so no scroll position
  // shows the card's own ground where the picture should be.
  const box = await frame.boundingBox();
  const lay = await layer.boundingBox();
  expect(lay!.height, "the layer must overhang its frame").toBeGreaterThan(box!.height);
  expect(lay!.y, "the picture must still cover the top of the frame").toBeLessThanOrEqual(box!.y + 1);
  expect(
    lay!.y + lay!.height,
    "the picture must still cover the bottom of the frame",
  ).toBeGreaterThanOrEqual(box!.y + box!.height - 1);
});

test("the card pictures are pinned flat without animation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const layer = page.locator("#work .card-art .card-art-layer").first();
  await layer.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 400));
  const tr = await layer.evaluate((el) => getComputedStyle(el).transform);
  expect(["none", "matrix(1, 0, 0, 1, 0, 0)"]).toContain(tr);
});

test("a keyboard visitor can skip the header on the homepage", async ({ page }) => {
  // Asserted as behaviour rather than presence: an element with the
  // class would pass a presence check while sitting visible above the
  // hero (the `.stage`-scoped style trap) or jumping nowhere (no
  // `id="main"`). So this focuses it the way a visitor reaches it,
  // checks it is off screen until then, follows it, and asserts the
  // page actually moved past the header.
  await page.goto("/");
  const skip = page.locator("a.skip");
  await expect(skip).toHaveCount(1);

  // Off screen before focus, on screen after. A skip link that is
  // always visible is clutter; one that never appears cannot be used.
  const before = await skip.boundingBox();
  expect(before, "the skip link should be off screen before focus").toBeTruthy();
  expect(before!.x + before!.width).toBeLessThan(0);

  await page.keyboard.press("Tab");
  await expect(skip).toBeFocused();
  const after = await skip.boundingBox();
  expect(after!.x, "focusing the skip link should bring it on screen").toBeGreaterThanOrEqual(0);

  // It has somewhere to go, and going there clears the header.
  const main = page.locator("main#main");
  await expect(main).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
});

test("the keyboard shortcut opens the launcher on the homepage", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  const palette = page.getByRole("dialog");
  await expect(palette, "nothing should be open before the shortcut").toHaveCount(0);

  await page.keyboard.press("ControlOrMeta+k");
  await expect(
    palette,
    "Cmd/Ctrl+K opens the launcher on every other route and must here too",
  ).toBeVisible();
});

test("every generated picture on the homepage says it is cover art", async ({
  page,
}) => {
  /*
    **This test used to say no picture on the homepage may be anything but
    a real capture, and Meg reversed that on Dec 5 2026 in two words:
    "prices and art are fine".** It is rewritten rather than deleted,
    because a rule that is merely removed is a rule nobody decided to stop
    keeping, and the thing it was protecting against has not changed: a
    generated picture of a dashboard, sitting on a card that names a
    product, is a fabricated screenshot however pretty it is.

    What replaced the ban is Meg's own idea, which is better than the ban
    was. The art is a *cover*: it says "Cover art" on its face, and the
    real capture is one flip behind it saying "Real screen". So the
    promise this now asserts is the one the design actually makes:

      1. every asset the page draws is either a real capture under
         `/shots/` or studio art under `/ocean/`, and exists on disk;
      2. every card showing art says so, in words, on the card;
      3. every card showing a capture says *that*, so the two are never
         confusable;
      4. and the work section is still captures only, with no art in it at
         all — which is the original rule, unweakened, in the one place
         the page is making a claim about work it did.

    Point 4 is why this is not a softer test. The place the old rule
    mattered most still enforces it exactly.

    Both `img`/`<source>` and CSS `background-image` are collected,
    because the design draws most of its pictures as backgrounds and a
    sweep that asked only for `img` would have reported a clean page while
    nineteen of its twenty-eight pictures went unexamined.
  */
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  /* Scrolled through, because the cards are revealed and the clips mount
     on intersection: an unscrolled page draws a fraction of its art. */
  for (let i = 0; i < 14; i += 1) {
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(140);
  }

  const drawn = await page.evaluate(() => {
    const out: { src: string; where: string; note: string }[] = [];
    const strip = (u: string) => u.replace(/^https?:\/\/[^/]+/, "").split("?")[0];

    document.querySelectorAll("img").forEach((el) => {
      out.push({ src: strip(el.getAttribute("src") ?? ""), where: "img", note: "" });
      el.closest("picture")
        ?.querySelectorAll("source")
        .forEach((sr) =>
          (sr.getAttribute("srcset") ?? "")
            .split(",")
            .map((part) => part.trim().split(/\s+/)[0])
            .filter(Boolean)
            .forEach((u) => out.push({ src: strip(u), where: "source", note: "" })),
        );
    });

    document.querySelectorAll("video").forEach((el) => {
      const poster = el.getAttribute("poster");
      if (poster) out.push({ src: strip(poster), where: "poster", note: "" });
      el.querySelectorAll("source").forEach((sr) =>
        out.push({ src: strip(sr.getAttribute("src") ?? ""), where: "clip", note: "" }),
      );
    });

    document.querySelectorAll<HTMLElement>("*").forEach((el) => {
      const bg = getComputedStyle(el).backgroundImage;
      if (!bg || bg === "none" || !bg.includes("url(")) return;
      for (const m of bg.matchAll(/url\(["']?([^"')]+)["']?\)/g))
        out.push({
          src: strip(m[1]),
          /* The class list is how rule 2 and 3 below find a card's own
             art frame; `.art-note` is the words printed on it. */
          where: el.className?.toString() ?? el.tagName,
          /* The note is looked up on the nearest `.card-art` frame
             rather than inside the element carrying the picture, and
             that is not defensive: the picture now lives on
             `.card-art-layer`, an absolutely positioned child, so
             `.art-note` is its *sibling*. Scoped to the painted
             element this guard went on finding every image and
             stopped finding a single label, which would have reported
             the cover-art rule broken everywhere. The one surface
             whose label this protects is the one a tidy-up deletes. */
          note: (
            (el.closest(".card-art") ?? el).querySelector(".art-note")
              ?.textContent ?? ""
          ).trim(),
        });
    });
    return out;
  });

  expect(
    drawn.length,
    "the homepage draws pictures; finding none would make this pass by vacuum",
  ).toBeGreaterThan(10);

  /* 1. Nothing from anywhere else, and nothing missing from the repo. */
  for (const a of drawn) {
    expect(
      a.src,
      `the homepage is drawing "${a.src}", which is neither a capture under ` +
        "/shots/ nor studio art under /ocean/",
    ).toMatch(/^\/(shots|ocean)\//);
    expect(
      existsSync(join(process.cwd(), "public", a.src)),
      `${a.src} is on the homepage and not on disk`,
    ).toBe(true);
  }

  /* 2 and 3. A card's picture has to say which kind it is. Scoped to
     `.card-art`, because a band's backdrop names no product and makes no
     claim; a card does both. */
  const frames = drawn.filter((a) => a.where.includes("card-art"));
  expect(
    frames.length,
    "the product and work cards draw their pictures as card-art frames",
  ).toBeGreaterThan(5);

  for (const f of frames) {
    if (f.src.startsWith("/ocean/"))
      expect(
        f.note,
        `a card is showing generated art (${f.src}) without saying so. That ` +
          "line is what stops a jellyfish being read as a dashboard",
      ).toBe("Cover art");
    else if (f.note)
      /* A capture may be unlabelled (the work grid's pictures are all
         captures and the section says so once); what it may never do is
         wear the cover-art label. */
      expect(
        f.note,
        `${f.src} is a real capture labelled "${f.note}"`,
      ).toBe("Real screen");
  }

  /* 4. The original rule, unchanged, where the page claims work it did. */
  const inWork = await page.evaluate(() => {
    const sec = document.querySelector("#work");
    if (!sec) return null;
    const urls: string[] = [];
    sec.querySelectorAll<HTMLElement>("*").forEach((el) => {
      const bg = getComputedStyle(el).backgroundImage;
      for (const m of (bg ?? "").matchAll(/url\(["']?([^"')]+)["']?\)/g))
        urls.push(m[1].replace(/^https?:\/\/[^/]+/, "").split("?")[0]);
    });
    sec.querySelectorAll("img").forEach((el) =>
      urls.push((el.getAttribute("src") ?? "").split("?")[0]),
    );
    return urls;
  });
  expect(inWork, "the homepage should still have a work section").not.toBeNull();
  expect(
    (inWork ?? []).length,
    "the work section is built out of captures; with none there is nothing " +
      "here to get wrong",
  ).toBeGreaterThan(0);
  expect(
    (inWork ?? []).filter((u) => !u.startsWith("/shots/")),
    "every picture in the work section is a real capture under /shots/. Art " +
      "is allowed on this page as a labelled cover, never as the evidence",
  ).toEqual([]);
});

/*
  Reduced motion loses the animation, never the work.

  **A review bot found this on the head that shipped the reel, and the
  lesson is why the test survived the reel.** The old version of this
  asserted that five project *titles* were in the document under
  `reduce`, and it passed the whole time the stacked fallback was
  rendering no screenshots at all: a reduced-motion visitor read five
  descriptions with no picture of any of them, on a site whose first
  design rule is "show the work".

  The shape of the failure is what carries over. Under `reduce` this page
  removes its video, holds its drift and lands every reveal on its end
  state — and the reveals are the new way the work could disappear, since
  their hidden state is `opacity: 0` and the observer that clears it
  never fires when nothing scrolls. A text assertion cannot see a missing
  picture, so this counts captures that actually loaded.
*/
test("reduced motion keeps the work grid's captures, not just its words", async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width: 1440, height: 900 },
  });
  const page = await ctx.newPage();
  await page.goto(STAGE_HOME);
  await page.waitForTimeout(800);

  const section = page.locator("#work");
  await expect(section, "the work should render under reduced motion").toBeVisible();

  /* Nothing is faded: under `reduce` every reveal is on its end state
     from the first paint, without an observer having fired. */
  const faded = await page
    .locator("#work [data-reveal]")
    .evaluateAll((els) =>
      els
        .filter((e) => parseFloat(getComputedStyle(e).opacity) < 0.99)
        .map((e) => e.textContent?.trim().slice(0, 40)),
    );
  expect(faded, "a reveal left hidden under reduced motion is content lost").toEqual(
    [],
  );

  /*
    **This counted four captures, which was `StageWork`'s number, and that
    component no longer has a caller.** `#work` is now the nine-card grid in
    `components/home/WorkGrid.tsx`, so the promise is the same one — a
    visitor who asked for no motion still gets the pictures rather than a
    list of titles — against a different number of pictures.

    The number is read from `work` rather than written as 9, for the reason
    the router's count is: a count is a claim about evidence, and the grid
    renders exactly the items that have a capture (`w.shot`). A card added
    to `lib/content.ts` is then covered here without anybody remembering.
  */
  const expected = work.filter((w) => w.shot).length;
  const shots = section.locator("img");
  expect(
    await shots.count(),
    `every one of the ${expected} captures should render`,
  ).toBe(expected);
  for (let i = 0; i < expected; i += 1) {
    await shots.nth(i).scrollIntoViewIfNeeded();
    await expect
      .poll(
        () => shots.nth(i).evaluate((el: HTMLImageElement) => el.naturalWidth),
        { message: `capture ${i + 1} should have actually loaded`, timeout: 10000 },
      )
      .toBeGreaterThan(0);
    /*
      Loaded is not the same as on screen, and the pan is what makes the
      difference here: a card that is panning serves the tall `-strip`,
      which under `reduce` would sit cropped rather than framed. The
      `<picture>`'s first source is `media="(prefers-reduced-motion:
      reduce)"`, so the branch a reduced-motion visitor gets is the static
      `-card` frame, and `currentSrc` is the only thing that says which
      source the browser actually chose.
    */
    await expect(shots.nth(i), `capture ${i + 1} should be visible`).toBeVisible();
    const chosen = await shots
      .nth(i)
      .evaluate((el: HTMLImageElement) => el.currentSrc);
    expect(
      chosen,
      `capture ${i + 1} should be served the static card frame under reduce, not a pannable strip`,
    ).not.toContain("-strip");
  }

  await ctx.close();
});

/*
  The work survives a browser with no WebGL.

  Nothing on this page is a canvas any more — the approved design is
  video, images and CSS — which is exactly why this is worth keeping
  rather than deleting: it is the assertion that would fail the day
  somebody adds a shader behind the hero and the headline goes with it
  when the shader cannot compile.
*/
test("the work still shows without WebGL", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function () {
      return null;
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.waitForTimeout(1200);

  await expect(
    page.locator("h1"),
    "the headline should survive a browser with no WebGL",
  ).toBeVisible();

  const body = (await page.locator("body").textContent()) ?? "";
  /* `homeFeature` and `homeCards` are work ids now, so the title to
     look for is resolved from the same list the page renders from. */
  for (const id of [homeFeature, ...homeCards]) {
    const title = work.find((w) => w.id === id)?.title;
    expect(title, `${id} should be a real work item`).toBeTruthy();
    expect(body, `${title} should still be listed with no WebGL`).toContain(title!);
  }

  await ctx.close();
});

/*
  Every page title is set by one component.

  **This guards the failure it was written after, which no other test here
  could see.** Measured on Nov 24 2026, the eight page titles rendered in
  three typefaces, three weights and five sizes: 74px Inter on the homepage,
  48px weight-500 Fraunces on /services, 36px weight-600 Space Grotesk on
  /catalog, 64px on /brightbase. Every page built, every test passed, no
  console error anywhere. The cause was that `StackedHeading` lived in
  `components/home/`, so five homepage sections used it and every other page
  hand-wrote its own ramp inline.

  CLAUDE.md forbids exactly this everywhere else: a derived value has one
  author and is never re-derived inline. The type scale is a derived value,
  and it had eight authors, so this asserts the property rather than the
  component. A page that goes back to a hand-rolled `h1` fails here even if
  it imports nothing and looks fine in a screenshot, which is the point:
  **the previous state of this was invisible to a build, a test and a
  Lighthouse run, and only visible by measuring.**

  The size is read rather than hardcoded, from whichever page runs first, so
  retuning the clamp in `StackedHeading` does not fail this. What may not
  drift is that they all agree.

  The homepage is deliberately absent. Its hero is the one bespoke heading
  on the site, set over video in a fixed near-white with a two-face
  composition, and `OceanHero` says so in a comment. The face is absent too:
  Fraunces or Space Grotesk per page is Meg's open brand decision, recorded
  in `StackedHeading` and on /services, and this test must not quietly
  settle it.
*/
test("every page title is the same size and weight, from one component", async ({ page }) => {
  const paths = [
    "/services",
    "/tools",
    "/catalog",
    "/about",
    "/brightbase",
    "/turnover",
    "/demo",
    "/welcome-book",
    "/privacy",
    "/terms",
    "/work/maine-cleaning-co",
  ];

  await page.setViewportSize({ width: 1440, height: 900 });
  const seen: { path: string; size: number; weight: string }[] = [];

  for (const path of paths) {
    await page.goto(path);
    const h1 = page.locator("h1").first();
    await expect(h1, `${path} should have a visible h1`).toBeVisible();

    const got = await h1.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { size: Math.round(parseFloat(cs.fontSize)), weight: cs.fontWeight };
    });
    seen.push({ path, ...got });
  }

  /* Weight is absolute: the treatment is large-and-light, and `.display`
     (unlayered, font-weight 600) silently beating `font-normal` is the way
     this breaks without anyone writing a number down. */
  for (const s of seen) {
    expect(
      s.weight,
      `${s.path} renders its page title at weight ${s.weight}, not 400 — a hand-rolled h1, ` +
        "or the unlayered `.display` class winning over `font-normal`",
    ).toBe("400");
  }

  /* Size is relative: whatever the clamp resolves to, every page agrees. */
  const base = seen[0];
  for (const s of seen) {
    expect(
      s.size,
      `${s.path} renders its page title at ${s.size}px but ${base.path} renders ${base.size}px — ` +
        "page titles come from StackedHeading so that there is one answer",
    ).toBe(base.size);
  }
});

/*
  The ocean art never carries a claim.

  **CLAUDE.md's first rule is that nothing on this site invents proof, and
  the cast is read by every page with art on it.**

  This used to guard three fields and the riskiest was `reef`, the analogy
  line, because on /services it sat directly above a service's name, its
  pain, its outcome and, a screen below, its price — a caption in that
  position reads as part of the pitch. That field is gone: Meg asked for
  the metaphor off the site on Nov 25 2026 and nothing renders a caption
  any more.

  What is left still needs guarding, and arguably needs it more now that
  the obvious offender has been removed. `creature` and `artAlt` are the
  words shipped with Meg's pictures, and `artAlt` in particular is read
  aloud to anybody using a screen reader on four different pages. Meg's
  original Firefly still had a HUD on it reading pH 8.1 and "BIODIVERSITY
  INDEX HIGH", which is ordinary scene dressing on an ocean picture and is
  precisely what must not survive onto a page selling software.

  So `lib/ocean.ts` states the rule and this asserts it: no digit anywhere
  in the cast's own words. A number is the thing a reader would take as
  evidence, and it is also the cheapest thing for a future edit to add
  without noticing.

  Asserted on the data rather than the rendered page on purpose. Every
  surface reads `lib/ocean.ts`, so guarding the source covers /services,
  the homepage service map and anything added later, including a page that
  does not exist yet.
*/
test("the ocean art claims nothing countable", () => {
  for (const member of CAST) {
    for (const [field, text] of [
      ["creature", member.creature],
      ["artAlt", member.artAlt],
    ] as const) {
      expect(
        text,
        `cast.${member.id}.${field} contains a digit: "${text}". The cast may ` +
          "name what is in the photograph; a number beside a service reads as evidence",
      ).not.toMatch(/\d/);
    }
  }

  /*
    And every service has one.

    A member naming a service that does not exist is already a build error,
    because `CastMember.id` is the `ServiceCategory` union rather than a
    string. The gap the type cannot close is the other direction: a *fifth*
    service added to `lib/content.ts` compiles perfectly, and then
    `castFor` returns undefined for it and whatever reads it shows one
    thing bare among four with a picture. Nothing errors and the page
    looks almost right, which is the failure mode this whole file exists
    for. (/services was the reader this was written about; the Nov 28
    rebuild dropped the art from it, and `lib/reef.ts` and the case-study
    pages still read the cast.) CLAUDE.md records that this list went from five
    categories to four once already, so it does move.
  */
  const withArt = new Set(CAST.map((c) => c.id));
  for (const s of services) {
    expect(
      withArt.has(s.id),
      `the service "${s.id}" has no cast member, so its row renders without the ` +
        "picture every other row has — add one to lib/ocean.ts",
    ).toBe(true);
  }
});

/*
  The art on the homepage carries no claim.

  **This replaced `the dive runs the length of the page`, then `the
  homepage shows its art in chapters`, then the single still beside the
  approach statement — and it is being retargeted a fourth time.** Each
  of those guarded a particular way of showing Meg's own pictures, and
  each was dropped by a later decision about the page. The Nov 29
  homepage has no `.art` element at all: the approach statement it sat
  beside went with the long page, and the one piece of Meg's own imagery
  left is `components/home/Ambient.tsx` — her reef footage, heavily
  darkened, painted behind the whole page with the poster standing in
  for it under `reduce` and before it loads.

  Deleting the test with the component would have been the easy half
  four times running. The seam rule in CLAUDE.md asks what depended on
  the removed thing, and what depends on it here is a *promise*, not an
  element: that the imagery on this page is art rather than evidence. A
  picture gains a claim the moment it is given a caption, a number or a
  link, and the ambient layer is now the obvious place for a well-meaning
  edit to reach for all three — a line of copy over the clip, a figure,
  a "see the reel" link. The promise is asserted on whatever is carrying
  the art, so it moved to `.home-amb`.

  **It is a stronger place to assert it than `.art` was, for one
  reason.** The old still sat in the reading column and anything added to
  it would have been visible. This layer spans the page behind the
  content, so a caption or a number dropped into it reads as part of the
  page rather than as part of a picture, which is precisely the
  confusion between art and evidence this test exists to refuse.
  `aria-hidden` matters more here too: a screen reader walking the
  document must not meet the backdrop at all.

  It also still asserts the scroll-scrubbed backdrop is gone rather than
  merely unused. A component that is deleted but whose class name creeps
  back in is how a 2.8MB download returns without anybody deciding to
  bring it back.
*/
/*
  **The homepage's words, which nothing checked until now.**

  The first rule in CLAUDE.md is "no made-up stats, testimonials, client
  names, logos, outcome numbers, addresses or phone numbers, anywhere",
  and Meg's standing instruction since Nov 28 is to leave pricing off
  until the shape of the site is settled. Both were enforced on the
  pictures and on the artwork and on neither word of the prose.

  This was found rather than imagined. Planting "Trusted by 400+ Maine
  businesses. Sites from $1,500." in the hero left all 77 tests green:
  "every picture on the homepage is a real capture of something real"
  polices images, "the homepage's art carries no claim" polices the
  ocean artwork, and "it says nothing about how many people use it"
  does not exist here. The page could have said anything.

  **Money is the half that is exact, and it is the one worth leaning
  on.** `linx`'s landing page learned the same thing the hard way: a
  wording sweep cannot catch a fabricated board, so the rule there was
  moved onto the prices, which a fabricated listing cannot avoid
  carrying. The homepage shows no amount at all right now, so "none"
  is a line that can be drawn exactly rather than argued about.

  **The claim sweep is a heuristic and says so**, in the way
  `calendars.BLOCK_MARKERS` is allowed to be one: its failure mode is a
  sentence somebody rephrases, not a silent falsehood. It looks for the
  shapes a marketer reaches for, and it is deliberately digit-based.
  Spelled numbers are not swept because this page legitimately says
  "Nine of them" about work that is counted from `lib/content.ts`, and
  describes a real client as an "eight-year-old cleaning company". A
  sweep that caught those would be turned off within a week, and a
  guard nobody can leave on is not a guard.

  **Scope is the homepage, deliberately.** `/services`, `/catalog`,
  `/welcome-book` and `/tools` all still render amounts, and whether
  they should is Meg's decision rather than this test's. Widening this
  to the whole site is the thing to do the day that is settled, and is
  one line.
*/
test("every price on the homepage exists in lib/content.ts", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  /* Everything a visitor can read, the footer and the contact band
     included, not just `main`: a claim in the footer is still a claim. */
  const text = (await page.locator("body").innerText()).replace(/\s+/g, " ");

  expect(
    text.length,
    "the homepage rendered no text at all, so this test would assert nothing",
  ).toBeGreaterThan(400);

  /*
    **This asserted that the homepage shows no amount at all, and Meg
    reversed that on Dec 5 2026: "prices and art are fine".** Rewritten
    rather than deleted, for the reason the cover-art test above gives:
    the line moved, so the test moves with it, because a rule that is
    merely removed is a rule nobody decided to stop keeping.

    **And the rule it becomes is the stronger half of what it was.** "No
    price" was a line that could be drawn exactly, which is why it was
    chosen while prices were off the site; it was never the thing being
    protected. The thing being protected is the first rule in CLAUDE.md,
    and the AI Studio page is precisely how that rule gets broken: its
    "Live Estimate Summary" quotes $2,400, $3,600, $4,200 and $5,800,
    adds up to $5,150, and not one of those figures exists anywhere in
    `lib/content.ts`. A working calculator is the most convincing
    possible place to invent a number, and it was aimed at a contractor
    on the screen where they decide whether to call.

    So: every amount the page renders has to be an amount the price list
    actually contains. `ScopeBuilder` parses `smallProjects` rather than
    retyping it, so this holds by construction today and will say so the
    day somebody types a figure in by hand.

    **Proved by planting the live page's own $2,400 and watching this
    fail**, which is the only way to know a guard like this works. The
    volume-claim sweep below is untouched: nothing about prices going
    back on the page makes an invented client count acceptable.
  */
  const allowed = new Set<string>();
  const add = (raw: string) => {
    for (const m of raw.matchAll(/\$\s?([\d,]+(?:\.\d+)?)/g))
      allowed.add(m[1].replace(/,/g, ""));
  };
  for (const p of smallProjects) add(p.price);
  /* `studioStats` carries one: "$0 to scope, nothing binding", which is a
     real claim about how Meg works and is exactly the kind of figure this
     rule exists to permit. Missing it out was how this test first failed —
     on an honest number, which is the useful direction for a guard like
     this to be wrong in. */
  for (const stat of studioStats) add(stat.value);
  /* `Service` has no price field at all, which is itself the record of a
     decision: the four categories are quoted to scope, and the only fixed
     figures the studio publishes are `smallProjects`. `marketItems` is
     dormant and nothing reads its strings today, but it is swept so that
     a future caller waking them does not trip this. */
  for (const item of marketItems) add(item.price ?? "");
  expect(
    allowed.size,
    "lib/content.ts should carry some prices; with none this test could only " +
      "pass on a page that shows none either, which is no longer the rule",
  ).toBeGreaterThan(0);

  const shown = [...text.matchAll(/\$\s?([\d,]+(?:\.\d+)?)/g)].map((m) =>
    m[1].replace(/,/g, ""),
  );
  const invented = [...new Set(shown)].filter((n) => !allowed.has(n));
  expect(
    invented,
    `the homepage quotes ${JSON.stringify(invented)}, which is not in ` +
      "lib/content.ts. Prices on the page are fine; prices the price list " +
      "has never heard of are a made-up number shown to a buyer",
  ).toEqual([]);

  /* A spelled currency amount is not parsed above, so it is refused
     outright: "two thousand dollars" would slip past a digit sweep. */
  expect(
    text.match(/\b\d[\d,.]*\s?(?:dollars|usd)\b/gi) ?? [],
    "an amount written in words still has to come from the price list; " +
      "write it as a figure so it can be checked",
  ).toEqual([]);

  /*
    **Every pattern carries a sentence it must match, and that is the
    load-bearing part of this list.**

    The first version of this guard was verified by planting three
    things on the page: a price, a star rating and "trusted by". All
    three were caught, the test went green, and eight patterns had
    never been run against anything at all. Codex then found that one
    of the eight could not fire: `/\b(?:#1|number one)\b/i` puts `\b`
    before `#`, and a word boundary needs a word character on one side,
    so "Maine's #1 web studio", "The #1 choice" and "#1 in Southern
    Maine" all passed clean. It matched only "studio#1", which nobody
    writes. The guard against unbackable claims silently allowed the
    most familiar claim there is.

    A regex that cannot match is this file's own recurring failure in
    another costume: a test that cannot fail. So the examples below are
    asserted first, every run. A pattern that stops matching its own
    example fails here rather than going quiet, and adding a pattern
    without an example does not compile.
  */
  const CLAIMS: { re: RegExp; name: string; example: string }[] = [
    { re: /\btrusted by\b/i, name: "trusted by", example: "Trusted by 400+ Maine businesses" },
    { re: /\bjoin\s+\d/i, name: "join <n>", example: "Join 300 Maine businesses" },
    {
      re: /\bover\s+\d[\d,]*\s*(?:\+\s*)?(?:happy\s+|satisfied\s+)?(?:clients|customers|businesses|companies|projects|sites|builds)\b/i,
      name: "over <n> clients",
      example: "Over 120 clients served",
    },
    {
      re: /\b\d[\d,]*\s*\+\s*(?:happy\s+|satisfied\s+)?(?:clients|customers|businesses|companies|projects|sites|builds)\b/i,
      name: "<n>+ clients",
      example: "400+ businesses and counting",
    },
    {
      re: /\b\d[\d,]*\s+(?:happy|satisfied)\s+(?:clients|customers|businesses)\b/i,
      name: "<n> happy clients",
      example: "120 happy clients",
    },
    { re: /\b\d(?:\.\d)?\s*(?:\/\s*5|-?\s*star)\b/i, name: "a star rating", example: "Rated 4.9/5 by local owners" },
    {
      re: /\b\d[\d,]*\s?%\s*(?:satisfaction|happy|success|uptime)\b/i,
      name: "a satisfaction percentage",
      example: "100% satisfaction guaranteed",
    },
    /* Two patterns, because `#` is not a word character and so cannot
       sit behind the same `\b` as a word can. `(?!\d)` keeps it off
       "Suite #12". */
    { re: /#\s?1(?!\d)/, name: "#1", example: "Maine's #1 web studio" },
    { re: /\bnumber one\b/i, name: "number one", example: "The number one choice for contractors" },
    { re: /\baward[- ]winning\b/i, name: "award-winning", example: "an award-winning studio" },
    { re: /\bbest[- ]in[- ](?:class|state|maine)\b/i, name: "best in class", example: "best-in-class support" },
    { re: /\bindustry[- ]leading\b/i, name: "industry leading", example: "industry-leading speed" },
  ];

  const inert = CLAIMS.filter((c) => !c.re.test(c.example)).map((c) => c.name);
  expect(
    inert,
    `these patterns cannot match their own example, so they guard nothing: ${JSON.stringify(inert)}`,
  ).toEqual([]);

  const found = CLAIMS.filter((c) => c.re.test(text)).map((c) => c.name);
  expect(
    found,
    `the homepage makes a claim it cannot back: ${JSON.stringify(found)}`,
  ).toEqual([]);
});

test("the homepage's art carries no claim", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(STAGE_HOME);

  await expect(
    page.locator(".ocean-backdrop"),
    "the scroll-scrubbed backdrop was removed; its class should not come back",
  ).toHaveCount(0);

  /* **The art is the scenes now, and this test moved with it.** It
     asked about `.home-amb`, one fixed clip behind the whole page, and
     that layer is gone: the homepage carries framed scenes down the
     scroll instead. What it was guarding did not change — the art has
     to resolve, because art that 404s is a flat black page no other
     assertion here would notice, and it has to claim nothing. */
  const clip = page.locator(".stage.home .sc-frame--clip");
  await expect(clip, "the homepage should carry its one framed clip").toHaveCount(1);

  /* No `<img>` to ask `naturalWidth` of: the poster is painted as the
     frame's background so it stands in before the clip loads, if it
     never loads, and under `reduce`. So the URL the browser computed is
     fetched. */
  const poster = await clip.evaluate((el) => {
    const bg = getComputedStyle(el).backgroundImage;
    return /url\(["']?([^"')]+)["']?\)/.exec(bg)?.[1] ?? "";
  });
  expect(poster, "the frame should be carrying a poster").toMatch(/\.(webp|jpg|png)$/);
  expect(
    (await page.request.get(poster)).status(),
    `the clip's poster (${poster}) should have loaded`,
  ).toBe(200);

  /* The cut-out is the page's other piece of art, and it is checked at
     a width that actually serves it: the `<picture>` hands the `<img>`
     a 43-byte transparent GIF below 900px, so asking about the real
     file on a phone would be asking about the placeholder. */
  const cast = page.locator(".stage.home .sc-cast");
  await expect(cast, "the homepage should carry its one cut-out").toHaveCount(1);
  const castSrc = await cast.locator("img").evaluate((el) => (el as HTMLImageElement).currentSrc);
  expect(castSrc, "above `shell` the cut-out should be the real file").toMatch(/\.webp$/);
  expect(
    (await page.request.get(castSrc)).status(),
    `the cut-out (${castSrc}) should have loaded`,
  ).toBe(200);

  /* Neither claims anything: no heading, no caption, no link, no
     number, and nothing for a screen reader to read out as a statement
     about the business. */
  const art = page.locator(".stage.home .sc-frame--clip, .stage.home .sc-cast");
  expect(
    await art.locator("h1, h2, h3, figcaption, a, button").count(),
    "the art is a picture, not a section with copy",
  ).toBe(0);
  expect(
    (await art.evaluateAll((els) => els.map((e) => e.textContent ?? "").join(""))) ?? "",
    "a number beside the work reads as evidence",
  ).not.toMatch(/\d/);
  expect(
    await art.evaluateAll((els) => els.every((e) => e.getAttribute("aria-hidden") === "true")),
    "it is decoration, and says so to a screen reader",
  ).toBe(true);
});

/*
  Daylight stays readable under every dark island.

  **This is the fifth time the same mistake has shipped, so it finally
  gets a test.** CLAUDE.md records #115, a chip hardcoded dark that went
  white-on-white in Harbor, and #118, illustrations drawn in white that
  vanished when the site went light. Since then: the hero's near-white
  type stranded on cream when its video moved to a Harbor-only backdrop,
  a CastFrame caption inheriting the dark island's tokens on a cream page
  at 2.21:1, and now the below-hero dive wash covering the light theme,
  which left `ReefMap`'s heading at 2.79:1 over rgb(145,145,144). Every
  one of them rendered perfectly and failed no build.

  The shape is always identical: something declares `cp-night`, which
  re-points the tokens to the dark theme so its text comes out
  near-white, and then in Daylight it has nothing dark to sit on. So the
  rule is asserted directly rather than through any one symptom — in the
  light theme, anything wearing `cp-night` must have a dark thing painted
  behind it. `.night-band` is how a full section gets one and the frames
  paint their own ground; what matters here is that *something* does.

  Asserted on the rendered page in the light theme, because that is the
  only place this is visible. A unit test on the class list would pass
  for all five of the failures above.

  **It moved from /services to the routes Daylight still reaches, and
  the move is the point rather than a tidy-up.** It was asserted on
  /services because that was where `cp-night` did its work: four
  `CastFrame`s on a page the light theme genuinely painted cream. The
  Nov 26 inner-page pass made /services one near-black world in both
  themes, like the homepage, so the check there became a test that
  cannot fail — which is exactly what the note above it said about the
  homepage one commit earlier, and exactly the quiet half this file
  keeps warning about.

  So it sweeps every route this pass did **not** convert, which is
  where `.cp`'s Daylight branch still applies and where the next
  `cp-night` island would land. Nothing wears the class on those routes
  today; the rule is asserted anyway, because the failure it guards is
  somebody moving a frame onto one of them, and because the class is
  still live on three components.

  The other half of the decision — that the converted pages really are
  near-black in Daylight rather than merely untested there — is the test
  directly below this one.
*/
const DAYLIGHT_ROUTES = [
  "/brightbase",
  "/demo",
  "/welcome-book",
  "/privacy",
  "/terms",
  "/intake",
];

for (const route of DAYLIGHT_ROUTES) {
test(`in Daylight, nothing wearing cp-night sits on a light ground (${route})`, async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(route);
  await page.evaluate(() => {
    document.documentElement.dataset.theme = "light";
  });
  await page.waitForTimeout(900);

  const offenders = await page.evaluate(() => {
    const luma = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    const out: { what: string; bg: string; luma: number }[] = [];
    for (const el of Array.from(document.querySelectorAll(".cp-night"))) {
      const r = el.getBoundingClientRect();
      if (r.width < 40 || r.height < 24) continue;
      /*
        A frame whose whole box is a photograph carries its own ground —
        the picture *is* the dark thing behind it — and has no text for
        the dark tokens to strand. `CastFrame` on /services is four of
        these: masked, no background colour, an `<img>` filling the box.
        Reported as offenders they are a false positive, and the first
        thing a reader would do about them is delete this test.
      */
      const media = el.querySelector("img, video");
      if (media && !(el.textContent ?? "").trim()) {
        const m = media.getBoundingClientRect();
        if (m.width >= r.width * 0.9 && m.height >= r.height * 0.9) continue;
      }
      /* Walk up for the first thing that actually paints. The element may
         carry its own ground, or sit inside a band that does. */
      let n: Element | null = el;
      let bg: string | null = null;
      while (n && n !== document.documentElement) {
        const s = getComputedStyle(n).backgroundColor;
        const m = s.match(/rgba?\(([^)]+)\)/);
        if (m) {
          const v = m[1].split(",").map(Number);
          const a = v[3] === undefined ? 1 : v[3];
          if (a >= 0.6) {
            bg = s;
            break;
          }
        }
        n = n.parentElement;
      }
      const v = bg ? bg.match(/\d+/g)!.slice(0, 3).map(Number) : [247, 244, 239];
      const L = luma(v);
      if (L > 90) {
        const tag = el.tagName.toLowerCase();
        const id = el.id ? "#" + el.id : "";
        out.push({ what: tag + id, bg: bg ?? "(nothing painted: the cream page)", luma: Math.round(L) });
      }
    }
    return out;
  });

  expect(
    offenders,
    `${route}: these force dark-theme tokens, so their text is near-white, and in ` +
      "Daylight they have nothing dark behind them: " +
      offenders.map((o) => `${o.what} on ${o.bg} (luma ${o.luma})`).join("; ") +
      " — give the section `night-band`, or its own dark ground",
  ).toEqual([]);
});
}

/*
  The converted pages are one near-black world, in both themes.

  **This is the decision the inner-page pass actually made, asserted
  rather than left to a screenshot.** The approved homepage has no light
  branch at all, by Meg's sign-off. If /services were still cream in
  Daylight, a visitor who picked Daylight in ⌘K would get a near-black
  homepage and a cream services page, which is "a different website one
  click later" again, moved from the typeface onto the theme. So the six
  routes the homepage leads to carry `.cp-inner`, and
  `:root[data-theme="light"] .cp:not(.cp-inner)` steps aside for them.

  Asserted as *the two themes render the same ground and the same ink*,
  which is the property, rather than against a hex this test would then
  own a second copy of. It fails if the class comes off a wrapper, if a
  light branch is written for it, or if the `:not()` is dropped — three
  changes that each look completely fine in the file they are made in.

  The near-black assertion on top of the equality is what stops the pair
  passing by both being wrong.
*/
test("the converted pages are the same near-black world in both themes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  const ground = async (path: string, theme: "dark" | "light") => {
    await page.goto(path);
    await page.evaluate((t) => {
      if (t === "light") document.documentElement.dataset.theme = "light";
      else delete document.documentElement.dataset.theme;
    }, theme);
    await page.waitForTimeout(400);
    return page.evaluate(() => {
      /*
        **`.cp` rather than `.cp-inner`**, which is the difference
        between a test and a test that cannot fail. Asked for
        `.cp-inner` it found nothing when the class was taken off the
        wrapper and fell through to the `.stage` the header is mounted
        in, which is near-black in both themes by definition — so
        removing the thing this guards made it pass. Document order
        makes the page's own wrapper the first match either way.

        **`.std` was added on Dec 5**, when the homepage became the AI
        Studio design and stopped wearing either class. The promise is
        unchanged and still worth asking of `/`: that world has no
        `[data-theme="light"]` branch at all, so Daylight must leave it
        near-black rather than half-converting it, which is exactly what
        the two reads below compare.
      */
      const el = document.querySelector(".cp, .std, .stage") as HTMLElement;
      const cs = getComputedStyle(el);
      const luma = (c: string) => {
        const v = (c.match(/\d+/g) ?? ["0", "0", "0"]).slice(0, 3).map(Number);
        return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
      };
      return {
        bg: cs.backgroundColor,
        ink: cs.color,
        bgLuma: Math.round(luma(cs.backgroundColor)),
        inkLuma: Math.round(luma(cs.color)),
      };
    });
  };

  for (const path of [
    "/",
    "/services",
    "/tools",
    "/about",
    "/catalog",
    /* Converted Nov 27 2026 with the planner polish: it wore `.cp` and
       PanelHeader, so the one free tool Meg most wants to send people to
       was the clearest instance of "a different website one click later". */
    "/turnover",
    "/work/maine-cleaning-co",
  ]) {
    const harbor = await ground(path, "dark");
    const daylight = await ground(path, "light");

    expect(
      daylight,
      `${path} renders differently in Daylight (${daylight.bg} on ${daylight.ink}) than in ` +
        `Harbor (${harbor.bg} on ${harbor.ink}) — it should be one near-black world in both, ` +
        "like the homepage it is reached from",
    ).toEqual(harbor);

    expect(
      harbor.bgLuma,
      `${path} should be near-black and its ground measures luma ${harbor.bgLuma}`,
    ).toBeLessThan(30);
    expect(
      harbor.inkLuma,
      `${path} should carry light ink on that ground and measures luma ${harbor.inkLuma}`,
    ).toBeGreaterThan(170);
  }
});

/*
  The header, which is the one thing on every page.

  Two things are asserted and both are failures Meg named out loud.

  **One: a phone can reach the site from it.** Below 860 the approved
  design drops the links, so before the menu existed a visitor at 390
  had a wordmark, a search affordance and one button — /services and
  /tools were not reachable from the header at all, on the width most of
  her buyers use. The links were in the stylesheet and unreachable on
  screen, which is a failure no build, no type check and no Lighthouse
  run says a word about, and which a test that merely counted anchors
  would have passed. So it is asserted by opening the menu and
  *following* a link, the same way the demos test is.

  **Two: it says where you are.** Her words were "I really want a better
  header saying title whatever". The bar carries the page's name beside
  the wordmark on every inner page, and on the homepage — which has no
  title above its hero — it names the band being read instead. Asserted
  on the rendered bar rather than on the prop, because the prop being
  passed and the name being visible are different claims.
*/
test("on a phone, the header reaches the rest of the site", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  await expect(
    page.getByRole("navigation", { name: "Main" }),
    "the bar's own links are off at this width, which is the design",
  ).toBeHidden();

  await page.locator("button.menubtn").click();
  const menu = page.getByRole("navigation", { name: "Site" });
  await expect(menu, "the menu button should open a menu").toBeVisible();

  /* Every link in it has to go somewhere, and one of them is followed. */
  for (const a of await menu.getByRole("link").all())
    expect(await a.getAttribute("href"), "a menu link with no href").toBeTruthy();

  await menu.getByRole("link", { name: "Services", exact: true }).click();
  await expect(page).toHaveURL(/\/services$/);
  await expect(
    page.getByRole("navigation", { name: "Site" }),
    "arriving somewhere should close the menu behind you",
  ).toHaveCount(0);
});

/*
  **The homepage's header reaches the site at full width too, and this
  test exists because the change that made it fail shipped past every
  other check.**

  Meg asked for "a big Linx Studio" instead of words in the header, so
  the homepage's link list is gone. `globals.css` hides `.menubtn` above
  860, because every other page has the links there and a hamburger
  beside them would be two ways to the same places. Both rules are
  right on their own. Together, measured at 1440, the homepage's header
  held a wordmark, a search icon and one button, and `/services`,
  `/tools` and `/marketplace` could not be reached from it at all.

  That is word for word the failure CLAUDE.md records from the 390px
  bar, arriving on the desktop a year later, and the phone test above
  could not see it: it sets a 390 viewport, where `.menubtn` was already
  shown. Nothing else on the page changes, nothing errors, and the bar
  looks deliberate.

  So this asks the question at the width the regression lives at, and it
  asks it by *using* the thing rather than by counting elements: open
  whatever the header offers and follow a link out of it. A header whose
  menu renders and goes nowhere fails here.
*/
test("on a desktop, the homepage header still reaches the rest of the site", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  /*
    **Asked of whatever the header offers, because the mechanism changed
    under it and the promise did not.** This clicked `header
    button.menubtn`, which was the only way into the site from the Dec 5
    header and is hidden above 900 on the one that replaced it, where the
    link row is in the bar itself. Left as it was, the test failed on a
    header that reaches the whole site perfectly well — and had it been
    "fixed" by deleting it, the regression it was written for would have
    had nothing watching for it at this width again.

    So it takes either route: the bar's own links if they are there, else
    the menu the button opens. A header with neither fails here, which is
    the thing that actually shipped once.
  */
  const inline = page.locator("header").getByRole("navigation", { name: "Main" });
  const door = (n: ReturnType<typeof page.locator>) =>
    n.getByRole("link", { name: "Services", exact: true });

  /* The bar's own row if it carries the door, else the menu behind the
     button. Asked in that order rather than on visibility alone, because
     a row that is visible and four doors short is the failure this test
     found: the homepage's header led to a smaller site than every other
     page's, at the width nobody tests. */
  let nav = inline;
  if (!(await inline.isVisible()) || (await door(inline).count()) === 0) {
    await page.locator("header button.menubtn").click();
    nav = page.getByRole("navigation", { name: "Site" });
  }

  await expect(
    nav,
    "at 1440 the header must offer a way into the site, in the bar or " +
      "behind the menu button",
  ).toBeVisible();

  const links = await nav.getByRole("link").all();
  expect(links.length, "an empty nav is the same as no nav").toBeGreaterThan(3);
  for (const a of links)
    expect(await a.getAttribute("href"), "a nav link with no href").toBeTruthy();

  /* Followed, not counted. */
  await door(nav).click();
  await expect(page).toHaveURL(/\/services$/);
  await expect(page.locator("h1")).toBeVisible();
});

test("the header says which page you are on", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  for (const [path, name] of [
    ["/services", "Services"],
    ["/tools", "Free tools"],
    ["/about", "About"],
    ["/catalog", "Catalog"],
    ["/work/maine-cleaning-co", "Case study"],
  ]) {
    await page.goto(path);
    await expect(
      page.locator("header .here"),
      `${path} should name itself in the header`,
    ).toContainText(name);
  }

  /*
    **The homepage half is gone, because the homepage no longer has this
    slot.** It asserted that the bar named the band being read — scroll
    to `#work` and the header says "Examples" — which was the answer to
    "the homepage has no title above the hero, so what goes beside the
    wordmark". Meg's answer on Dec 5 was a different one: "instead of
    words in the header just have a big Linx Studio". The band name was
    one of the words, and a `/ Examples` in 0.66rem mono beside a 1.55rem
    wordmark is the thing she was asking to remove.

    What went with it is a real promise, so it is worth naming rather
    than quietly dropping: the spy that named the band is not exercised
    anywhere on the homepage now. It is still exercised on the five
    routes above, which is where `here` is a page title rather than a
    scroll position, and `StageTopBar` still accepts `spy` for a page
    that wants it. If the homepage ever takes a title slot back, this is
    the assertion to restore.
  */
});

/*
  The scene's loop, which no other test on this page can see.

  **Retargeted twice, and each time the promises moved and did not
  change.** It pointed at `.stage .hero [data-vid] video` when the old
  12.6-screen page opened on a full-bleed clip; then at `.home-amb`, one
  ambient layer fixed behind the whole page. Meg's verdict on that layer
  was "you never use it the right way up there", so her footage is
  framed scenes down the scroll now (`components/home/Scene.tsx`), and
  `.sc-frame--clip` is what carries every promise this test and the
  three below it were written for.

  **The one thing that genuinely changed is when the clip is allowed to
  run.** The ambient layer was on screen from first paint by
  construction; a scene is a card in the flow and starts only when it
  owns 45% of the screen, which is what keeps two clips from ever
  playing at once. So these tests scroll to it first, and a test that
  forgot to would read as "nothing ran it" rather than as its own bug.

  Why this needs a test at all is unchanged: nothing else here can see
  it. The copy, the grid, the filter and the contrast all read exactly
  the same whether that clip is decoding or dead on its poster.

  **What is asserted is the controller, because the attribute cannot do
  it.** `SceneClip` deliberately ships no `autoPlay` — poster first,
  clip fetched and started when the scene is reached — which makes
  `paused === false` a state no markup can produce. Only a live `play()`
  call gets there. The same goes for `preload`: it is authored `"none"`
  and the controller rewrites it to `"auto"` and calls `load()`, so
  finding `"auto"` here *is* the fetch having been ordered, and the
  request on the wire confirms it arrived at the network.
*/
test("the scene clip plays when its scene is reached, and stops for anyone who asks it to", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  const clipRequests: string[] = [];
  page.on("request", (r) => {
    if (/\/ocean\/reef-band\.(?:webm|mp4)/.test(r.url())) clipRequests.push(r.url());
  });

  await page.goto(STAGE_HOME);

  /* **Reach the scene before asking about its clip.** The ambient layer
     this replaced was `position: fixed; inset: 0` and so on screen from
     first paint; a scene is a card in the flow, and `SceneClip` starts
     a clip only when its own scene owns 45% of the screen. Waiting for
     `StageMotion` first is not a timing nicety: the reveals below the
     fold have not run yet, so the document is shorter than it will be,
     and a scroll measured against that layout lands somewhere else once
     the page grows. */
  await expect(page.locator("html[data-reveal-ready]")).toHaveCount(1);
  await page.locator(".stage.home .sc-frame--clip").scrollIntoViewIfNeeded();

  const video = page.locator(".stage.home .sc-frame--clip video");
  await expect(
    video,
    "the homepage's scene should carry one looping clip",
  ).toHaveCount(1);

  /* Autoplay-by-script still needs all three of these, and iOS needs
     playsInline or it refuses to start and draws a play button over the
     art. `autoplay` is absent on purpose: the poster is the first
     screen and the controller is what starts the decode after paint. */
  await expect(video).toHaveJSProperty("loop", true);
  await expect(video).toHaveJSProperty("muted", true);
  await expect(video).toHaveJSProperty("playsInline", true);
  expect(
    await video.evaluate((v: HTMLVideoElement) => v.hasAttribute("autoplay")),
    "the clip must not autoplay from markup: the scene decides when it runs",
  ).toBe(false);

  /* With no `autoplay` attribute, an unpaused video is proof the
     controller called `play()` — there is no other way to reach it. */
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.paused), {
      message: "the scene clip is sitting frozen on its poster: nothing ran it",
      timeout: 20000,
    })
    .toBe(false);

  /*
    **The playhead is deliberately not asserted here, and that is a loss
    rather than an oversight.** The old hero was `shot-one`, the one
    clip in the folder with a WebM sibling, so this could compare two
    `currentTime` readings and tell "it was started" from "it is
    running". `reef-band` ships as H.264 only and the Chromium this
    suite drives has no AVC decoder, so it sits at zero while reporting
    itself unpaused, and a check demanding movement would fail on the
    runner and pass nowhere a visitor can see. Giving this clip a WebM
    sibling is what would buy the assertion back — the same price the
    old note named, and the same note is left here so the next person
    knows it is payable.
  */

  /* It ordered the fetch, which is the other half the attribute cannot
     do: authored `preload="none"`, rewritten on start. */
  await expect(video).toHaveJSProperty("preload", "auto");
  await expect
    .poll(() => clipRequests.length, {
      message: "the clip was started but never actually requested",
      timeout: 20000,
    })
    .toBeGreaterThan(0);

  /* The still is the clip's own first frame, carried on the frame as
     well as on the element's poster, so the scene reads the same when
     the video cannot play at all — which is exactly what this runner
     does. */
  const poster = await page
    .locator(".stage.home .sc-frame--clip")
    .evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(poster, "a still should sit under the scene clip").toContain(
    "reef-band-poster",
  );
});

/*
  **Retargeted with the page (#159), and the shape of the guarantee got
  stronger rather than weaker.** This used to count two clips — the hero
  and the start band's — and assert each was `display: none` and paused.
  The hero is gone; the ambient layer took its place, and `Ambient` does
  not hide its video under `reduce`, it declines to render one at all.
  So the ambient half is asserted as an absence, which is what CLAUDE.md
  asks for in the first place: a paused or transparent video still costs
  the decode somebody asked to avoid.

  The start band's clip is still a real `<video>` in the document, so it
  keeps the hidden-and-paused check it always had, and the count is
  pinned at exactly one so a third clip cannot slip onto the page
  unexamined.
*/
test("a visitor who asked for no motion gets the frame, not the loop", async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const page = await ctx.newPage();
  await page.goto(STAGE_HOME);
  await page.waitForTimeout(800);

  await expect(
    page.locator(".stage.home .sc-frame--clip video"),
    "the scene clip must not exist at all under prefers-reduced-motion, " +
      "because a hidden or paused video still costs the decode",
  ).toHaveCount(0);

  const clips = page.locator(".stage [data-vid] video");
  expect(
    await clips.count(),
    "the start band's clip should be the only `<video>` left on the page",
  ).toBe(1);
  await expect(
    clips.first(),
    "the start band's clip should be removed from view under reduced motion",
  ).toBeHidden();
  await expect(clips.first()).toHaveJSProperty("paused", true);

  /* And the frame is still there, so the scene is a picture rather than
     a hole: the poster is the frame's own background. */
  const poster = await page
    .locator(".stage.home .sc-frame--clip")
    .evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(poster, "the still should carry the scene instead").toContain(
    "reef-band-poster",
  );

  await ctx.close();
});

/*
  Two ways the reveals could have hidden the page for good, both found by
  a review bot on #155 and both real.

  The hidden state is keyed on an attribute only JavaScript sets, which
  makes "what if that never happens" the whole question. `data-js`
  covered a visitor with scripting off. It did not cover printing, where
  nothing scrolls and no observer fires, and it did not cover the worse
  case: the inline script runs, the attribute is set, and the React chunk
  never arrives — so nothing can ever mark a section revealed and the
  page is permanently blank below the fold with its HTML right there.
*/
test("printing before scrolling does not print blank sections", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  /* Deliberately no scroll: this is the visitor who lands and hits print. */
  await page.emulateMedia({ media: "print" });
  await page.waitForTimeout(300);

  const faded = await page.locator("[data-reveal]").evaluateAll((els) =>
    els
      .filter((e) => parseFloat(getComputedStyle(e).opacity) < 0.99)
      .map((e) => e.textContent?.trim().slice(0, 40)),
  );
  expect(
    faded,
    "every section must be solid on paper — printing does not scroll, so " +
      "anything still waiting on an observer prints as empty space",
  ).toEqual([]);
});

test("the page fails open if the app never hydrates", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();

  /* The exact shape of the failure: the document and its inline script
     load, and the client chunks do not. JavaScript is *enabled*, so the
     no-script path does not apply. */
  await page.route("**/_next/static/chunks/**", (r) => r.abort());
  await page.goto("/", { waitUntil: "domcontentloaded" });

  /* The watchdog fires at 4s. */
  await page.waitForTimeout(6000);

  const faded = await page.locator("[data-reveal]").evaluateAll((els) =>
    els
      .filter((e) => parseFloat(getComputedStyle(e).opacity) < 0.99)
      .map((e) => e.textContent?.trim().slice(0, 40)),
  );
  expect(
    faded,
    "with the app's own scripts blocked, the hidden state must expire and " +
      "leave the page readable rather than a column of blanks",
  ).toEqual([]);

  await ctx.close();
});

/*
  Turning reduced motion on **while the page is open** stops the motion.

  **This guarded `Drift`, then the hero loop, and now the ambient layer
  (#159) — the bug it was written for is a shape rather than a
  component.** `Drift` read `matchMedia(...).matches` once at mount, so a
  visitor who switched the preference mid-visit kept the animation
  running; `MovingChapter` had the mirror-image fault, able to stop and
  never start again. The preference is a request a person can change, not
  a setting read at a moment in time.

  So it is re-pointed at the biggest thing on the current page: the
  ambient clip, which is also the most expensive thing to leave decoding
  for somebody who asked for no motion. `Ambient` watches the query
  rather than reading it once, and its answer is to unmount the element —
  so what this asserts is that the `<video>` leaves the document and
  comes back, which is a stricter statement than the pause it used to
  check.
*/
test("turning reduced motion on mid-visit stops the scene clip", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(STAGE_HOME);

  /* **Reach the scene before asking about its clip.** The ambient layer
     this replaced was `position: fixed; inset: 0` and so on screen from
     first paint; a scene is a card in the flow, and `SceneClip` starts
     a clip only when its own scene owns 45% of the screen. Waiting for
     `StageMotion` first is not a timing nicety: the reveals below the
     fold have not run yet, so the document is shorter than it will be,
     and a scroll measured against that layout lands somewhere else once
     the page grows. */
  await expect(page.locator("html[data-reveal-ready]")).toHaveCount(1);
  await page.locator(".stage.home .sc-frame--clip").scrollIntoViewIfNeeded();

  const clip = page.locator(".stage.home .sc-frame--clip video");
  await expect
    .poll(() => clip.evaluate((v: HTMLVideoElement) => v.paused).catch(() => true), {
      timeout: 10_000,
      message: "the scene clip never started, so this cannot test it stopping",
    })
    .toBe(false);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(
    clip,
    "the clip is still in the document after the visitor asked for no " +
      "motion, which is the decode cost they asked to avoid",
  ).toHaveCount(0);

  /* And back, because a preference changed in either direction is still a
     request: a controller that can only stop is half a controller. */
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(
    clip,
    "turning motion back on left the scene a still for good",
  ).toHaveCount(1);
  await expect
    .poll(() => clip.evaluate((v: HTMLVideoElement) => v.paused), {
      timeout: 10_000,
      message: "the clip came back to the document but nothing played it",
    })
    .toBe(false);
});

/*
  No clip costs anything until somebody reaches it.

  **The exemption is gone, and that is the rebuild making this test
  stronger rather than weaker.** There has always been one filename
  allowed on the wire before a scroll: first the hero's, then the
  ambient layer's, because a clip fixed behind the whole page is on
  screen at first paint and fetching it immediately is the point of it.
  The homepage carries neither now. Its clips are scenes further down
  and the start band's is further down still, so the honest assertion is
  that the list is *empty* — and a future clip that loads at the top
  fails this rather than being waved through by an exemption written for
  a layer that no longer exists.

  The rest is unchanged. The start band's clip is 1MB, which is fine as
  something a visitor descends into and indefensible as something every
  visitor downloads to look at two lines of type. `preload="none"` plus
  an observer is what makes that true, and nothing else on the page
  would notice if it stopped being true.

  Playback itself is deliberately NOT asserted here. These clips ship as
  H.264 only and the browser this suite drives is a Chromium build
  without that decoder, which is why what is asserted is the thing that
  is true everywhere: nothing is fetched early, it is fetched when
  reached, and it has a real first frame to stand in if the decode never
  happens.
*/
test("the start band's clip costs nothing before it is reached", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  const videoRequests: string[] = [];
  page.on("request", (r) => {
    if (/\/ocean\/.*\.(mp4|webm)/.test(r.url()))
      videoRequests.push(r.url().split("/").pop()!);
  });

  await page.goto(STAGE_HOME);
  await page.waitForTimeout(2000);

  const clip = page.locator("#contact [data-vid] video");
  await expect(clip, "the start band should carry its clip").toHaveCount(1);

  /* **What may be on the wire is what the visitor can already see**,
     and that is asserted rather than exempted by filename. The first
     scene sits just below the hero: measured at this viewport it is 49%
     visible at scroll 0, which is over `SceneClip`'s 0.45 threshold, so
     it starts and fetches without anybody scrolling — correct, because
     half of it is on screen. At a 700px-tall window the same scene is
     21% visible and does not. A filename exemption would therefore be a
     rule about this runner's window rather than about the page, so the
     check is the rule itself: anything fetched has to be a clip whose
     frame is genuinely on screen. */
  const onScreen = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>(".stage .sc-frame--clip, .stage [data-vid]")]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        const shown = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
        return r.height > 0 && shown / r.height >= 0.45;
      })
      .map((el) => el.querySelector("source")?.getAttribute("src")?.split("/").pop() ?? "")
      .filter(Boolean),
  );
  const unseen = [...new Set(videoRequests)].filter((u) => !onScreen.includes(u));
  expect(
    unseen,
    "a visitor who has not scrolled must not pay for a clip they cannot see",
  ).toEqual([]);
  expect(
    [...new Set(videoRequests)],
    "the start band's clip is far below the fold and must never be among them",
  ).not.toContain("moorings-band.mp4");

  /* Every clip carries a poster, which is the whole fallback when
     autoplay is refused, the codec is missing, or the file never
     arrives. Every `<video>` on the page is swept rather than just this
     one, because this runner cannot decode any of them, so their
     posters are doing the work right now. */
  const posterless = await page
    .locator(".stage video")
    .evaluateAll((els) => els.filter((v) => !(v as HTMLVideoElement).poster).length);
  expect(posterless, "every clip needs its own first frame as a poster").toBe(0);

  /* Now reach it, and it should be fetched. */
  await clip.scrollIntoViewIfNeeded();
  await expect
    .poll(() => videoRequests.filter((u) => u.startsWith("moorings")).length, {
      message: "the clip should be fetched once it is reached",
      timeout: 15000,
    })
    .toBeGreaterThan(0);
});

/*
  The one place the homepage says what is for sale.

  **It was the reef map, which had no test and was broken in both the
  ways a navigation can be**: on desktop its four pins read "01 THE LIGHT
  ABOVE" and "03 THE REEF ITSELF", with the service name only in
  `sr-only` text behind a click, and on a phone the labels were
  `lg:block`, so there were no words at all. Meg's word for the page was
  "scrambled". The approved design (#156) answered it with four rows that
  simply said the four things.

  **Retargeted for the rebuilt homepage (#159), and this is the one
  retarget here where the page's vocabulary changed rather than its
  markup.** Those four rows were `a[href="/services#<id>"]` carrying
  `services[].title`, `.tagline` and `.kinds`. They are gone on purpose:
  the old page asked the visitor's one question twice, once as five
  audience headers and again 4,000px later as the four `services`
  categories, and removing the second taxonomy is the entire point of the
  rebuild.

  **What carries "a visitor can find the thing they came for on a phone"
  now is the filter row inside the work grid** —
  `components/home/WorkGrid.tsx`, one chip per `ServiceCategory` in the
  plainer wording Meg asked for ("A website that gets you hired" rather
  than "Websites that bring work in"). So the promise is asserted there,
  and at the same strength: one chip per category rather than "at least
  one", counted off `services[]` so a fifth category with no way in from
  the homepage fails here, and each chip *pressed* rather than merely
  found, because a filter row that renders four labels and filters
  nothing is this page's version of a pin whose name is behind a click.

  **`services[].title`, `.tagline` and `.kinds` are still asserted in
  full, on `/services`, which is where that wording now lives alone.**
  Checking them is not optional just because the homepage stopped
  carrying them: those four strings are what the studio sells, and until
  this they had exactly one test. The homepage half of the old assertion
  is not weakened, it has moved to the page that still makes the claim.

  Still at 390px, because phone width is where the first version was
  actually broken, and because a chip row that collapses badly there is
  the likeliest way this breaks next.
*/
test("the homepage names all four services, and a phone can reach each one", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const band = page.locator("#work");
  await band.scrollIntoViewIfNeeded();

  /*
    **Re-pointed at the Dec 5 homepage's own filter row, which is the
    third markup this promise has been asked of and the first time it is
    asked of a row the component does not write by hand.** It was
    `.home-filters .home-chip` in `WorkGrid`; the AI Studio design has
    `.filters button` in `StudioHome`, built from `services` with a
    `Record<ServiceCategory, string>` of labels, so the chip-per-category
    guarantee is now also a compile error rather than only a test. Both
    are kept: a type error is no use to somebody who deletes a row from
    the JSX.
  */
  const chips = band.locator(".filters button");
  await expect(
    chips,
    "the work grid should offer one filter button per service category, plus All work",
  ).toHaveCount(services.length + 1);

  for (const service of services) {
    const label = STUDIO_FILTER_LABELS[service.id];
    const chip = band.locator(".filters button", { hasText: label });
    await expect(
      chip,
      `no way to reach "${service.id}" from the homepage at phone width`,
    ).toHaveCount(1);

    /* Pressed, not just present: the button has to narrow the grid to its
       own category, and the cards wear the same string it does, so the
       page cannot have two vocabularies for one question. */
    await chip.click();
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    const shown = await band.locator(".grid-3 .card .cat").allInnerTexts();
    expect(
      shown.length,
      `filtering to "${service.id}" should leave its own work on the page`,
    ).toBeGreaterThan(0);
    for (const seen of shown)
      expect(
        seen.trim().toLowerCase(),
        `a card from another category survived the "${service.id}" filter`,
      ).toBe(label.toLowerCase());
  }

  /*
    And no creature names where a service name belongs. The metaphor was
    removed from the copy on Nov 25 2026 and the cast it came from is
    still in `lib/ocean.ts`, and still read wherever the art renders — so
    the cheapest possible regression is somebody wiring `creature` back
    into this band, which would read perfectly and sell nothing.
  */
  const words = (await band.innerText()).toLowerCase();
  for (const member of CAST) {
    expect(
      words,
      `the work band is showing "${member.creature}". The art may carry ` +
        "a creature; the chips and cards name the kind of work",
    ).not.toContain(member.creature.toLowerCase());
  }

  /*
    The four categories themselves, in the studio's own wording, on the
    page that still carries them. This is the old homepage assertion
    unchanged except for where it is pointed.
  */
  await page.goto("/services");
  for (const service of services) {
    const section = page.locator(`#${service.id}`);
    await expect(
      section,
      `/services should still carry a section for "${service.id}"`,
    ).toHaveCount(1);
    await expect(section).toContainText(service.title);
    await expect(section).toContainText(service.tagline);
    /* The chips are the detail that makes a category concrete — the three
       services that were merged into "Getting your tools to talk" live in
       them, so dropping them would quietly un-sell two of them. */
    for (const kind of service.kinds) await expect(section).toContainText(kind);
    /* And a way into it from the page's own rail, which is what the
       homepage rows used to be. */
    await expect(
      page.locator(`header ~ * a[href="#${service.id}"], main a[href="#${service.id}"]`).first(),
      `no way to reach "${service.id}" on /services`,
    ).toBeVisible();
  }
});

/*
  Coming back to the tab starts the loop again.

  **A review bot found this on `MovingChapter` and it was real.**
  `visibilitychange` paused the clip and nothing resumed it: the only
  `play()` was inside the IntersectionObserver callback, and returning to
  a tab does not change what a clip intersects. So a visitor who switched
  away with it on screen came back to a looping video that had stopped
  looping, on screen, for the rest of the visit.

  **Retargeted to the ambient layer with the rebuild (#159)**, from the
  hero loop before it and the chapter before that — the component keeps
  changing and the shape does not. `Ambient` reconciles intersection, the
  motion preference and `document.hidden` in one function for this
  reason.

  It matters most here of anywhere it has lived. The ambient clip is
  `position: fixed` behind the whole page, so a hidden tab is the *only*
  way it can stop being seen — scrolling never takes it off screen — and
  that makes this the one test covering its half of "anything that loops
  stops when it cannot be seen". It is also worth keeping rather than
  deleting because every neighbouring check asserts the *stopping*. Not
  one of them asks whether it ever comes back, which is how a motion
  controller ends up able to stop and not start.
*/
test("a loop paused by a tab switch plays again on the way back", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(STAGE_HOME);

  /* **Reach the scene before asking about its clip.** The ambient layer
     this replaced was `position: fixed; inset: 0` and so on screen from
     first paint; a scene is a card in the flow, and `SceneClip` starts
     a clip only when its own scene owns 45% of the screen. Waiting for
     `StageMotion` first is not a timing nicety: the reveals below the
     fold have not run yet, so the document is shorter than it will be,
     and a scroll measured against that layout lands somewhere else once
     the page grows. */
  await expect(page.locator("html[data-reveal-ready]")).toHaveCount(1);
  await page.locator(".stage.home .sc-frame--clip").scrollIntoViewIfNeeded();

  const clip = page.locator(".stage.home .sc-frame--clip video");
  await expect
    .poll(() => clip.evaluate((v: HTMLVideoElement) => v.paused).catch(() => true), {
      timeout: 10_000,
      message: "the scene clip never started, so this cannot test it resuming",
    })
    .toBe(false);

  /* Playwright cannot background a tab, so the page is told it is hidden
     the way the browser would tell it. The component reads
     `document.hidden` and listens for the event, which is exactly what
     this drives. */
  const setHidden = (hidden: boolean) =>
    page.evaluate((h) => {
      Object.defineProperty(document, "hidden", { value: h, configurable: true });
      Object.defineProperty(document, "visibilityState", {
        value: h ? "hidden" : "visible",
        configurable: true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);

  await setHidden(true);
  await expect
    .poll(() => clip.evaluate((v: HTMLVideoElement) => v.paused), { timeout: 5_000 })
    .toBe(true);

  await setHidden(false);
  await expect
    .poll(() => clip.evaluate((v: HTMLVideoElement) => v.paused), {
      timeout: 5_000,
      message:
        "the scene clip is still paused after the visitor came back to the " +
        "tab, while sitting on screen claiming to be a looping video",
    })
    .toBe(false);
});

/*
  A loop stops once you have scrolled past it.

  **The page's own rule, and the rebuild (#159) moved which clip can
  break it.** CLAUDE.md: anything that loops stops when it cannot be
  seen. This was written against the old full-bleed hero video, which was
  plain markup with no controller at all on a 15-screen page — a video
  decoding through roughly fourteen screens nobody was looking at.

  That hero is gone. It was briefly untestable on this axis — the
  ambient layer that replaced it was `position: fixed; inset: 0`, on
  screen for the whole page by construction, so no scroll position took
  it out of view and pointing this at it would have been a check that
  could not fail. The scenes that replaced *that* are cards in the flow,
  so the axis is real again for them, and `SceneClip`'s own threshold is
  exercised by the tests above.

  This one stays on the start band's clip, which is driven by a
  different controller (`StageMotion`'s observer) and so is a separate
  claim rather than a duplicate of theirs. Both
  directions, because the fault this rule exists for has shown up as a
  controller that could stop and not start as often as the reverse. The
  clip is H.264-only and will not decode on this runner, which does not
  matter here: `paused` reports whether `play()` was called, and that is
  the whole question.
*/
test("the hero loop stops once it is scrolled past, and runs again on the way back", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(STAGE_HOME);

  const clip = page.locator("#contact [data-vid] video");
  await expect(clip, "the start band should carry its clip").toHaveCount(1);

  /* Wait for the controller before scrolling. `StageMotion` sets
     `data-reveal-ready` as the first thing it does, and scrolling ahead
     of it is a real flake rather than a timing nicety: the reveals below
     the fold have not run, so the document is shorter than it will be,
     and a scroll measured against that layout leaves the clip off screen
     once the page grows. Seen once, as "the clip never started". */
  await expect(page.locator("html[data-reveal-ready]")).toHaveCount(1);
  await clip.scrollIntoViewIfNeeded();
  await expect
    .poll(() => clip.evaluate((v: HTMLVideoElement) => v.paused), {
      timeout: 10_000,
      message: "the clip never started on screen, so this cannot test it stopping",
    })
    .toBe(false);

  /* Back to the top: the start band is the last thing on the page, so
     nothing of it is on screen here. */
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect
    .poll(() => clip.evaluate((v: HTMLVideoElement) => v.paused), {
      timeout: 5_000,
      message:
        "the start band's clip is still playing with none of it on screen, " +
        "which is the one thing CLAUDE.md says looping motion may not do",
    })
    .toBe(true);

  await clip.scrollIntoViewIfNeeded();
  await expect
    .poll(() => clip.evaluate((v: HTMLVideoElement) => v.paused), {
      timeout: 5_000,
      message: "the clip did not start again when it came back on screen",
    })
    .toBe(false);
});

/*
  The confirmation is on screen, not merely in the DOM.

  **This shipped broken and every check passed.** The homepage's reveal
  gate was on the two elements the contact section swaps between rather
  than on a wrapper around them, and `StageMotion` observes only what
  exists when its effect runs. So a successful submit mounted a fresh
  `data-reveal` element nobody was watching, it never got
  `data-revealed`, and it sat at `opacity: 0` with "Got it." inside it.
  The visitor filled in the form, pressed send, and watched the form
  vanish with nothing in its place, on the one interaction the page is
  built around.

  **The suite had a test for this and it passed**, because
  `toBeVisible()` does not consider opacity: an element faded to zero is
  "visible" to Playwright. That is CLAUDE.md's rule restated by a bug —
  prefer a test that asks whether the screen changed over one that asks
  whether the code ran — so this one reads the computed opacity and will
  not be fooled by the same thing twice.

  The API is stubbed rather than really posted: what is under test is
  whether the success state can be seen, not the endpoint, which has its
  own tests above.
*/
test("the contact confirmation is actually visible, not just mounted", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route("**/api/contact", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true }),
    }),
  );
  await page.goto("/");

  const section = page.locator("#contact");
  await section.scrollIntoViewIfNeeded();
  await section.locator('input[name="name"]').fill("Test Person");
  await section.locator('input[name="email"]').fill("test@example.com");
  await section.locator("textarea").first().fill("Checking the confirmation.");
  await section.locator('button[type="submit"]').first().click();

  const sent = section.locator(".sent");
  await sent.waitFor({ state: "attached", timeout: 15_000 });

  /* Past the 600ms transition and its 100ms delay with room to spare. */
  await expect
    .poll(
      () => sent.evaluate((el) => Number(getComputedStyle(el).opacity)),
      {
        timeout: 5_000,
        message:
          "the submit confirmation is in the DOM at zero opacity: the visitor " +
          "sent the form and saw it disappear with nothing in its place",
      },
    )
    .toBeGreaterThan(0.95);

  await expect(sent).toContainText("Got it.");
});

/*
  The GitHub proof on /about.

  **The thing worth asserting is that the image loaded**, not that an `<img>`
  is in the DOM. `public/shots/github.webp` is written by `npm run shots`
  against a live page, so the way this breaks is a capture that 404s or comes
  back empty after a rename, and Playwright will happily report a broken
  image as visible. So this reads `naturalWidth`, which is zero for an image
  the browser could not decode. That is the same lesson as the contact
  confirmation above, one property along: ask whether the screen changed, not
  whether the markup exists.

  It also checks the link actually goes to the profile, because a proof
  element that navigates somewhere else is worse than no proof element.
*/
test("the GitHub proof on /about shows a real capture and links to the profile", async ({
  page,
}) => {
  await page.goto("/about");

  const section = page.locator("#github");
  await section.scrollIntoViewIfNeeded();
  await expect(section).toBeVisible();

  const shot = section.locator("img").first();
  await expect(shot).toBeVisible();

  await expect
    .poll(() => shot.evaluate((el: HTMLImageElement) => el.naturalWidth), {
      timeout: 10_000,
      message:
        "the GitHub capture is in the DOM but decoded to nothing: the proof " +
        "section is showing a broken image where the evidence should be",
    })
    .toBeGreaterThan(0);

  const link = section.locator('a[href*="github.com"]').first();
  await expect(link).toHaveAttribute(
    "href",
    "https://github.com/msmall2691-eng",
  );
  await expect(link).toHaveAttribute("rel", /noreferrer/);
});

/*
  The nav's dropdowns, and every door behind them.

  **Two failures are being guarded and neither one looks broken.**

  *One: a door that opens on nothing.* The Catalog and Industries rows are
  filtered catalog URLs rather than pages of their own — written out above
  `siteNav`, where the trade is argued — and the query values are
  `CatalogType` and `CatalogIndustry` spellings typed as literals, because
  `lib/catalog.ts` imports `lib/content.ts` and so the nav cannot be built
  from the catalog without a cycle. A typo there renders a perfectly good
  catalog page with the filter silently ignored, or a filter that matches
  no rows. So every href is followed and the page is asked to show its
  filtered result, which is the only version of this check that fails when
  a visitor would land somewhere useless.

  *Two: a menu a keyboard cannot open.* The parent is a `<button>` so
  Enter and Space work without a handler, and the arrow keys and Escape
  are `components/SiteNav.tsx`'s own. Asserted by pressing them and
  reading `document.activeElement`, because a dropdown whose rows render
  and cannot be reached renders exactly like one that can.
*/
test("every door in the nav opens, by keyboard, onto something", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  /* Followed from a converted inner page rather than the homepage, so the
     bar under test is the in-flow mount as well as the fixed one. */
  /* **No door is offered that the data cannot answer.** The query values
     are literals in `lib/content.ts` (it cannot import the catalog, which
     imports it), so this is where they are checked against the catalog's
     own `typesPresent()` and `industriesPresent()` — the same functions
     the browser's filter rows are built from. A door the catalog has
     nothing behind renders a perfectly good "nothing matches" page, which
     is a product line claimed by a nav item and backed by nothing. */
  for (const node of siteNav) {
    for (const row of node.items ?? []) {
      const url = new URL(row.href, "https://x");
      const q = url.searchParams;
      const type = q.get("type");
      /* **An industry door is spelled two ways and both are checked.**
         The Industries rows became `/industries/<slug>` on Dec 3 2026;
         read only as `?industry=`, this guard would have gone quiet on
         every one of them while still passing, which is worse than the
         drift it exists to catch. `?industry=` stays understood because
         the catalog still answers it and a row may use it again. */
      const pathTrade = url.pathname.match(/^\/industries\/([a-z-]+)$/)?.[1];
      const industry = q.get("industry") ?? pathTrade;
      if (type)
        expect(typesPresent(), `nav offers "${row.label}" and the catalog has no ${type}`).toContain(type);
      if (industry)
        expect(
          industriesPresent(),
          `nav offers "${row.label}" and the catalog has nothing in ${industry}`,
        ).toContain(industry);
      await page.goto(row.href);
      await expect(
        page.locator("main h1"),
        `${row.href} (${row.label}) should render a page`,
      ).toBeVisible();
      /* A filtered catalog URL has to actually be filtered, and the
         browser's own refusal copy is a pass as much as a result is: what
         may not happen is the filter being ignored. */
      if (row.href.includes("?")) {
        const live = page.locator("[aria-pressed='true']");
        expect(
          await live.count(),
          `${row.href} rendered no pressed filter, so the query was ignored`,
        ).toBeGreaterThan(0);
      }
    }
  }

  await page.goto("/catalog");
  const parent = page.getByRole("button", { name: "Industries" });

  /* Space opens it. A link cannot do this, which is why the parent is a
     button and the destination is the panel's own first row. */
  await parent.focus();
  await page.keyboard.press("Space");
  await expect(parent).toHaveAttribute("aria-expanded", "true");

  /* And the rows are reachable from the keyboard that opened them. */
  await page.keyboard.press("ArrowDown");
  const first = await page.evaluate(() => document.activeElement?.textContent ?? "");
  expect(first, "ArrowDown should land on the first row").toContain("Cleaning");
  await page.keyboard.press("ArrowDown");
  const second = await page.evaluate(() => document.activeElement?.textContent ?? "");
  expect(second, "ArrowDown should walk the rows").not.toBe(first);

  /* Escape closes it and gives focus back to the thing it came from, so a
     visitor is not dropped at the top of the document. */
  await page.keyboard.press("Escape");
  await expect(parent).toHaveAttribute("aria-expanded", "false");
  expect(
    await page.evaluate(() => document.activeElement?.tagName ?? ""),
    "Escape should return focus to the button",
  ).toBe("BUTTON");
});

/*
  The site does not count itself.

  **Dec 1 2026, Meg's instruction: "stop counting shit ... and keeping
  our site small".** The homepage lines read "5 builds", "2 builds",
  "21 builds"; a filtered catalog read "2 things"; /tools set a single
  digit in 2.75rem type over "free tools below"; and the catalog card
  was called "9 free business tools". Each number was honest and
  computed, which is what made them easy to keep: the rule they were
  written under says a count is a claim about evidence, and they all
  passed it. None of them asked the prior question, which is whether
  to say a number at all. Below whatever threshold a visitor is
  carrying, a true small number argues against you.

  This replaces the test that checked those counts agreed with each
  other. That test could only ever have caught two numbers drifting
  apart, never the decision to print them, and it is exactly the sort
  of guard that keeps a thing alive by watching it so carefully.

  Scoped to a tally of the site's own inventory, so an ordinary number
  in prose, a price on /pricing, or a date is untouched.
*/
test("the site does not advertise how much of it there is", async ({ page }) => {
  const TALLY = [
    { re: /\b\d+\s+builds?\b/i, name: "a build count", example: "21 builds" },
    { re: /\b\d+\s+things?\b/i, name: "a things count", example: "2 things" },
    { re: /\b\d+\s+free (?:business )?tools?\b/i, name: "a tool count", example: "9 free tools" },
    { re: /\b\d+\s*\n?\s*free tools below\b/i, name: "the tools numeral", example: "9 free tools below" },
    { re: /\b\d+\s+projects?\b/i, name: "a project count", example: "12 projects" },
  ];

  /* Every pattern carries an example it must match. A regex nobody has
     seen match is a guard that passes because it cannot fire, which is
     how a wording check went green over "Maine's #1 web studio". */
  for (const c of TALLY) {
    expect(c.re.test(c.example), `${c.name}: the pattern must match ${c.example}`).toBe(true);
  }

  for (const route of ["/", "/catalog", "/catalog?type=marketing-tool", "/tools"]) {
    await page.goto(route);
    const text = await page.locator("body").innerText();
    for (const c of TALLY) {
      expect(
        c.re.test(text),
        `${route} shows ${c.name}: ${text.match(c.re)?.[0]}`,
      ).toBe(false);
    }
  }
});

/*
  And the tools are reachable from the bar, on every page.

  They were "stuck in a category and a million menus": a nav link to a
  page of nine inside a switcher, plus one catalog card filed under
  Marketing Tools. This asserts the rows exist and that one of them
  actually arrives, rather than that the menu rendered.
*/
test("every free tool is one click from the nav", async ({ page }) => {
  await page.goto("/catalog");
  const button = page.getByRole("button", { name: /^Free tools/ }).first();
  await expect(button, "Free tools should open a menu, not just link away").toBeVisible();

  const bb = (await button.boundingBox())!;
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  const panel = page.locator(".navpanel").first();
  await expect(panel).toBeVisible();

  const rows = await panel.getByRole("link").allInnerTexts();
  expect(rows, "the planner is the one Meg names first").toContain("Airbnb Cleaning Scheduler");
  expect(rows.length, "all of the tools, plus the browse-all row").toBeGreaterThan(5);

  const planner = panel.getByRole("link", { name: "Airbnb Cleaning Scheduler" });
  const href = await planner.getAttribute("href");
  await planner.click();
  await page.waitForURL((u) => u.pathname + u.search === href);
  await expect(page.locator("h1")).toBeVisible();
});

/*
  A dropdown you can open and cannot reach.

  `.navgroup` wraps only the button and the panel is absolutely
  positioned below it, so the 10px between them was inside neither
  element. A mouse travelling from the button to a row crossed that
  strip, `mouseleave` fired on the group, and the menu unmounted before
  the pointer arrived. Every dropdown in the nav, on every page
  carrying it. Codex found it on #185; `.nav-bridge` is the fix.

  This walks the pointer in steps and then CLICKS, rather than asking
  whether the menu rendered. The menu rendered the whole time, which is
  why nothing caught this: the failure was in the travel, not the
  markup. Playwright's own `click()` would also have passed, because it
  jumps straight to the target and never crosses the gap. Same lesson
  as the tap-scroll test that could not fail.
*/
/* **`/` was in this list and is not any more.** The homepage's header is
   one big wordmark with no link list, so there is no dropdown on it to
   reach; `/services` takes its place so the check still covers two
   routes rather than one, which is what makes it a claim about the nav
   instead of about a page. */
for (const route of ["/services", "/catalog"]) {
  test(`a mouse can reach a nav dropdown link on ${route}`, async ({ page }) => {
    await page.goto(route);
    const button = page.getByRole("button", { name: /^Catalog/ }).first();
    await expect(button, "the nav should carry a Catalog dropdown").toBeVisible();

    const bb = (await button.boundingBox())!;
    await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);

    const panel = page.locator(".navpanel, .nav-bridge").first();
    await expect(panel, "hovering the button should open the panel").toBeVisible();

    const link = panel.getByRole("link").first();
    const target = (await link.boundingBox())!;
    expect(
      target.y - (bb.y + bb.height),
      "there should be a gap, which is exactly what the bridge has to cover",
    ).toBeGreaterThan(0);

    // Travel like a hand does, through the gap, not around it.
    const sx = bb.x + bb.width / 2;
    const sy = bb.y + bb.height / 2;
    const tx = target.x + target.width / 2;
    const ty = target.y + target.height / 2;
    for (let i = 1; i <= 12; i++) {
      await page.mouse.move(sx + ((tx - sx) * i) / 12, sy + ((ty - sy) * i) / 12);
    }

    await expect(
      panel,
      "the panel should survive the trip from the button to its own rows",
    ).toBeVisible();

    const href = await link.getAttribute("href");
    await page.mouse.down();
    await page.mouse.up();
    /*
      `waitForURL`, not `waitForLoadState`. These rows are client-side
      navigations, so no new document loads and "domcontentloaded"
      resolves at once against the page we are still on. The first cut
      of this test read the URL in that instant and reported a working
      link as broken.
    */
    await page.waitForURL((u) => u.pathname + u.search === href);
    expect(
      new URL(page.url()).pathname + new URL(page.url()).search,
      "clicking the row should actually go there",
    ).toBe(href);
  });
}

/*
  Choosing a tool from the nav while already on /tools opens it.

  `Playground` read `?tool=` in a mount-only effect, which was correct
  while every link to a tool arrived from another page. The nav menu
  put tool links on /tools itself, and those are client-side
  navigations: the URL changed, the component never remounted, and the
  tool on screen stayed put under a URL claiming otherwise. Codex
  found it on #186.

  This asserts the tool that is actually open, not the URL — the URL
  was right the whole time the bug existed, so a test on the address
  bar would have passed through it. It switches twice, because a
  one-way check cannot tell "it reacts to the query" from "it happened
  to land on the one I asked for".
*/
test("choosing a tool from the nav switches it on the tools page", async ({ page }) => {
  await page.goto("/tools?tool=qr");

  const openTool = page.locator('[aria-current="true"], [aria-selected="true"], button[aria-pressed="true"]').first();
  await expect(openTool, "the deep link should open the tool it names").toContainText("QR code");

  const choose = async (label: string) => {
    const button = page.getByRole("button", { name: /^Free tools/ }).first();
    /* Switching scrolls the bench into view and the bar is in flow on
       this page, so it is above the viewport by the second switch. A
       visitor scrolls up to reach it; so does this. */
    await button.scrollIntoViewIfNeeded();
    const bb = (await button.boundingBox())!;
    await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
    const panel = page.locator(".navpanel").first();
    await expect(panel).toBeVisible();
    await panel.getByRole("link", { name: label }).click();
  };

  await choose("Instant quote");
  await expect(openTool, "the nav should switch the open tool, not only the URL").toContainText(
    "Instant quote",
  );

  await choose("Website check");
  await expect(openTool, "and again, so this is reacting rather than coinciding").toContainText(
    "Website check",
  );
});

/*
  The directory and the nav menu cannot disagree about the open tool.

  Codex's second finding on #186, and the one I had already waved
  through: open `?tool=qr`, pick a different tool from the in-page
  directory — which used to set state and leave the query alone — then
  choose the original from the nav menu. That row points at `?tool=qr`,
  which is still the URL, so there is no navigation and nothing to
  react to. The menu does nothing, with no feedback.

  The fix is that selecting in the directory writes the query too, so
  this is really asserting one thing: the URL is the single author of
  which tool is open. Written as the three-step sequence rather than
  as "selecting updates the URL", because the URL agreeing is the
  mechanism and the visitor getting the tool they asked for is the
  promise.
*/
test("the nav menu still works after picking a tool in the directory", async ({ page }) => {
  await page.goto("/tools?tool=qr");

  const openTool = page.locator('[aria-current="true"], [aria-selected="true"], button[aria-pressed="true"]').first();
  await expect(openTool).toContainText("QR code");

  /* Step two: the in-page directory, not the menu. */
  await page.getByRole("button", { name: /Invoice maker/ }).first().click();
  await expect(openTool, "the directory should open the tool it names").toContainText(
    "Invoice maker",
  );
  await expect(page, "and the URL should follow it, or the menu goes stale").toHaveURL(
    /[?&]tool=invoice\b/,
  );

  /* Step three: back to the tool we started on, from the menu. This is
     the click that used to do nothing. */
  const button = page.getByRole("button", { name: /^Free tools/ }).first();
  /* Opening a tool scrolls the bench into view, and /tools carries the
     bar in flow rather than fixed, so by now it is above the viewport.
     A real visitor scrolls back up to use it; the test has to as well,
     or it measures a button that is not on screen. */
  await button.scrollIntoViewIfNeeded();
  const bb = (await button.boundingBox())!;
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  const panel = page.locator(".navpanel").first();
  await expect(panel).toBeVisible();
  await panel.getByRole("link", { name: "QR code" }).click();

  await expect(openTool, "the menu must open the tool it names, every time").toContainText(
    "QR code",
  );
});

/*
  The rail's selection and the keyboard's focus are the same thing.

  Two findings from Codex on #189, one root: the active card and the
  focused link could drift apart.

  Clicking a turned card focuses its link before `click` fires, so the
  focus handler had already made it active and the guard that stops a
  background card navigating stood down. Arrowing with a link focused
  moved the rail and left focus behind, so the front card said one
  project and Enter opened another.

  Both are asserted on what the visitor gets — which card is forward,
  and where the browser actually went — rather than on the handlers.
*/
test("clicking a card at the back brings it forward instead of opening it", async ({
  page,
}) => {
  await page.goto(STAGE_HOME);
  const rail = page.locator(".home-rail");
  await rail.scrollIntoViewIfNeeded();

  const front = page.locator(".home-card[data-at] .home-title");
  const first = (await front.innerText()).trim();

  /*
    A card behind the front one, clicked on the sliver a visitor can
    actually reach. Which edge that is depends on the side: the cards
    to the right of centre are overlapped on their left, so their
    right edge is what is exposed. Aiming at the covered side lands on
    the front card instead — which is what the first version of this
    test did, and it reported a working guard as broken.
  */
  const front0 = (await page.locator(".home-card[data-at]").boundingBox())!;
  const back = page.locator(".home-card:not([data-at])").first();
  const box = (await back.boundingBox())!;
  const onRight = box.x > front0.x;
  await page.mouse.click(onRight ? box.x + box.width - 8 : box.x + 8, box.y + box.height / 2);
  await page.waitForTimeout(500);

  expect(
    new URL(page.url()).pathname,
    "a card at the back must come forward, not navigate",
  ).toBe(STAGE_HOME);
  expect(
    (await front.innerText()).trim(),
    "and the card that was clicked should now be the front one",
  ).not.toBe(first);
});

test("arrowing the rail takes the keyboard with it", async ({ page }) => {
  await page.goto(STAGE_HOME);
  const rail = page.locator(".home-rail");
  await rail.scrollIntoViewIfNeeded();

  /* Focus a card's link, the way Tab would land on it. */
  await page.locator(".home-card[data-at] .home-hit").focus();
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(500);

  const shown = (await page.locator(".home-card[data-at] .home-title").innerText()).trim();
  const focused = await page.evaluate(() => {
    const card = (document.activeElement as HTMLElement | null)?.closest(".home-card");
    return card?.querySelector(".home-title")?.textContent?.trim() ?? null;
  });

  expect(
    focused,
    "Enter must open the project on screen, so focus has to move with the rail",
  ).toBe(shown);
});

/*
  Without animation, a project opens on the first click.

  `prefers-reduced-motion: reduce` puts the cards back in a plain
  grid, and for a while the stylesheet was the only thing that knew
  it. The click handler kept treating every card but one as a
  background card to bring forward, so a reduced-motion visitor had
  to click a project twice: once to select a card that was already
  fully visible, once to follow the link. Codex found it on #189.

  Asserted as the thing the visitor experiences — one click, one
  navigation — rather than on the flag that now carries it.
*/
test("with motion off, one click opens the project", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(STAGE_HOME);

  /* Deliberately not the first card: the bug only showed on a card
     that was not already the selected one. */
  const card = page.locator(".home-card").nth(2);
  await card.scrollIntoViewIfNeeded();
  const link = card.locator("a.home-hit");
  const href = await link.getAttribute("href");
  expect(href, "the third card should be a real link to a project").toBeTruthy();

  await link.click();
  await page.waitForURL((u) => u.pathname + u.search === href, { timeout: 10000 });
  expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe(href);

  await context.close();
});

/*
  Every capture is keyed to a project that exists.

  `V4_SHOTS` and `V4_STILLS` hold the hand-cropped screenshots, looked
  up by `work[].id`. A key that matches no project does not throw and
  does not fail a build: the card silently falls back to `work[].shot`,
  the full uncropped capture.

  That is not a cosmetic fallback. The crops exist because the full
  screenshots carry demo amounts and customer names that must not be on
  the page, so a missed key is a disclosure dressed as a layout detail.

  It happened the moment the titles became ids on #191: one key was
  written unquoted (`BrightBase:` rather than `"BrightBase":`), the
  rename's quoted search passed straight over it, and every test stayed
  green. Codex caught it by reading. This is what catches the next one.
*/
test("every hand-cropped capture points at a real project", () => {
  const ids = new Set(work.map((w) => w.id));
  const orphans = [
    ...Object.keys(V4_SHOTS).map((k) => [k, "V4_SHOTS"] as const),
    ...Object.keys(V4_STILLS).map((k) => [k, "V4_STILLS"] as const),
  ].filter(([k]) => !ids.has(k));

  expect(
    orphans.map(([k, m]) => `${m}["${k}"] matches no work id`),
    "a capture keyed to nothing shows the uncropped shot instead, silently",
  ).toEqual([]);

  /* And the ids are unique, since the whole point of them is to be the
     one stable name for a project. */
  expect(new Set(work.map((w) => w.id)).size, "work ids must be unique").toBe(work.length);
});

/*
  **The cut-out is decoration, and decoration has two ways of going
  wrong that no build catches.**

  It can start being read out — an `alt` typed in by somebody being
  helpful turns a creature photograph into an announcement — and it can
  stay on the phone, where it is noise on the screen most of Meg's
  buyers use. Both render perfectly.

  **Retargeted from `HeroSprites` to `SceneCast`.** Four creatures used
  to sit behind the headline; Meg's verdict was "too much is moving", so
  the candidate she chose spends them one at a time down the scroll
  instead, and the homepage's one cut-out is the octopus beside the
  lines band. The component changed and neither promise did, so the
  locator moves and the assertions do not.

  So this asserts what the screen does rather than what the markup
  says: at 1440 the layer is painted and contributes nothing to the
  accessible tree, and at 390 it is `display: none` rather than merely
  shrunk. That stops neither fetch — see the test below, which is what
  actually holds that promise.
*/
test("the cut-out is decoration at 1440 and gone at 390", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(STAGE_HOME);

  const cast = page.locator(".stage.home .sc-cast");
  await expect(cast, "the cut-out should be painted at 1440").toBeVisible();

  const sprites = cast.locator("img");
  await expect(sprites, "one cut-out, per app/page.tsx").toHaveCount(1);

  /* `aria-hidden` on the wrapper is what keeps it out of the tree; an
     empty `alt` alone would still leave it an image. Asked of the
     rendered page rather than of the file. */
  expect(
    await cast.getAttribute("aria-hidden"),
    "the cut-out must be hidden from assistive tech",
  ).toBe("true");
  for (const alt of await sprites.evaluateAll((els) =>
    els.map((e) => (e as HTMLImageElement).getAttribute("alt")),
  )) {
    expect(alt, "a decorative cut-out may not carry alt text").toBe("");
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    cast,
    "the cut-out must be display:none on a phone, not merely shrunk",
  ).toBeHidden();
});

/*
  **And gone from the screen is not gone from the network.** The test
  above asserts `display: none` at 390 and its own comment called that
  "the only state that also stops the browser fetching the sprites",
  which is simply not how loading works: the browser decides what to
  request from the markup, before the stylesheet has hidden anything.
  Measured against a production build, a phone fetched all four of the
  hero's old sprites, 340 KB, on every visit. The cut-out that replaced
  them is one file and the same trap.

  So this asks the network rather than the layout, which is the only
  question that could have failed: `display: none` was there the whole
  time and true the whole time. The `<picture>` is what makes it pass,
  and reverting to a plain `<img>` fails here while changing nothing a
  person could see on either screen.

  The 1440 half is not symmetry. Without it, pointing the `<source>` at
  a width no desktop matches would also pass, and the cut-out would
  quietly become a blank pixel on the one screen that is supposed to
  show it.
*/
test("a phone does not download the cut-out", async ({ page }) => {
  const asked = (p: typeof page) => {
    const urls: string[] = [];
    p.on("request", (r) => {
      if (r.url().includes("/ocean/sprites/")) urls.push(r.url());
    });
    return urls;
  };

  await page.setViewportSize({ width: 390, height: 844 });
  const onPhone = asked(page);
  await page.goto(STAGE_HOME, { waitUntil: "networkidle" });
  expect(
    onPhone,
    "a phone hides the cut-out, so it must not spend a request on it",
  ).toEqual([]);

  /* A fresh page, because the first one has it in cache and would
     report zero requests whatever the markup said. */
  const wide = await page.context().newPage();
  await wide.setViewportSize({ width: 1440, height: 900 });
  const onDesktop = asked(wide);
  await wide.goto(STAGE_HOME, { waitUntil: "networkidle" });
  expect(
    onDesktop.length,
    "and a desktop must still get it, not a blank pixel",
  ).toBe(1);
  await wide.close();
});

/*
  **The cut-out stops when it cannot be seen**, which is CLAUDE.md's
  rule for anything that loops and was the one promise `HeroSprites`
  made in its own comment and did not keep: four infinite animations
  carried on compositing for the rest of the visit once the hero
  scrolled away. `SceneCast` inherited the rule along with the job, and
  gates its drift on a `data-live` attribute an observer sets.

  Asserted on the running animation rather than on the observer, for
  the drift canvas's lesson — instrumentation that says the code ran is
  not evidence the screen changed. `getAnimations()` is the browser's
  own account of what is playing, so a pause that does not reach the
  compositor fails here.
*/
test("the cut-out stops animating once its section is scrolled past", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(STAGE_HOME);

  const cast = page.locator(".stage.home .sc-cast--octo");
  const playState = () =>
    cast.locator("img").evaluate((el) => el.getAnimations().map((a) => a.playState));

  /* Reach it first. The hero's cast was behind the headline and so on
     screen at load; this one sits beside the lines band, and its drift
     is gated on an observer, so asking before scrolling would read as
     a dead animation rather than as an unreached one. */
  await expect(page.locator("html[data-reveal-ready]")).toHaveCount(1);
  await cast.scrollIntoViewIfNeeded();
  await expect
    .poll(playState, { message: "the octopus should be drifting while its section is on screen" })
    .toContain("running");

  /* Far enough that the section is wholly out of view. */
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect
    .poll(playState, { message: "the drift must stop once the section is off screen" })
    .not.toContain("running");

  await cast.scrollIntoViewIfNeeded();
  await expect
    .poll(playState, { message: "and start again when the section comes back" })
    .toContain("running");
});

/*
  **The site check on the homepage, and the one rule it exists under:
  every number and every finding is measured, never written.**

  `lib/siteFindings.ts` reads the audits Google's Lighthouse actually
  failed. Nothing asks a model what is wrong with a stranger's website,
  because a model asked that returns findings indistinguishable from
  measured ones, which is the first rule in CLAUDE.md arriving through a
  feature instead of a placeholder.

  These tests fulfil `/api/site-check` themselves, so no request reaches
  Google, nothing is spent, and the fixture is a Lighthouse-shaped
  response rather than a claim about any real site.
*/
const LIGHTHOUSE_FIXTURE = {
  finalUrl: "https://example.com/",
  scores: { performance: 41, accessibility: 78, bestPractices: 92, seo: 83 },
  findings: [
    {
      id: "uses-responsive-images",
      title: "Properly size images",
      means: "Images are being sent bigger than they are ever shown.",
      measured: "Potential savings of 1,100 KiB",
      savingsMs: 2400,
      category: "speed",
    },
    {
      id: "render-blocking-resources",
      title: "Eliminate render-blocking resources",
      means: "Files in the head hold up the first paint of the page.",
      measured: null,
      savingsMs: 760,
      category: "speed",
    },
    {
      id: "meta-description",
      title: "Document does not have a meta description",
      means: "The page has no description for search results to show.",
      measured: null,
      savingsMs: null,
      category: "found",
    },
  ],
};

test("the homepage check reports what Lighthouse measured, and opens one door", async ({
  page,
}) => {
  await page.route("**/api/site-check**", (route) =>
    route.fulfill({ json: LIGHTHOUSE_FIXTURE }),
  );

  await page.goto("/");

  const band = page.locator("#check");
  await expect(band, "the band renders when a key is configured").toBeVisible();

  await band.locator("#sc-url").fill("example.com");
  await band.getByRole("button", { name: /check my site/i }).click();

  /* The scores Lighthouse returned, not a sample. 41 is in the fixture
     and nowhere in the component, so a component that invented its own
     numbers fails here. */
  await expect(band.getByText("41", { exact: true })).toBeVisible();
  await expect(band.getByText("78", { exact: true })).toBeVisible();

  /* Each finding is shown in plain words. */
  await expect(
    band.getByText("Images are being sent bigger than they are ever shown."),
  ).toBeVisible();
  await expect(
    band.getByText("The page has no description for search results to show."),
  ).toBeVisible();

  /* A saving is attributed to Lighthouse rather than stated as fact,
     which is the difference between reporting a measurement and making
     a promise about somebody's business. */
  await expect(band.getByText(/Lighthouse estimates about 2\.4s/)).toBeVisible();

  /* One door, and it goes somewhere real. `components/Services.tsx`
     renders `id={s.id}`, so #websites is an anchor rather than a guess. */
  const door = band.getByRole("link", { name: /what a rebuild involves/i });
  await expect(door).toHaveAttribute("href", "/services#websites");
  await door.click();
  await expect(page).toHaveURL(/\/services#websites$/);
  await expect(page.locator("#websites")).toBeVisible();
});

/*
  **The band must never promise an outcome.** The whole feature is one
  step from "your site is losing you customers", which is an invented
  result about a business nobody has measured, and it would read as
  perfectly ordinary marketing copy. Asserted on the rendered band so it
  covers the copy in `lib/content.ts` and anything a component adds to
  it.
*/
test("the check claims no outcome it cannot measure", async ({ page }) => {
  await page.route("**/api/site-check**", (route) =>
    route.fulfill({ json: LIGHTHOUSE_FIXTURE }),
  );
  await page.goto("/");
  const band = page.locator("#check");
  await band.locator("#sc-url").fill("example.com");
  await band.getByRole("button", { name: /check my site/i }).click();
  /* `.first()` because the fixture has two costed findings and this only
     needs the result on screen before reading its copy. */
  await expect(band.getByText(/Lighthouse estimates/).first()).toBeVisible();

  const copy = (await band.innerText()).toLowerCase();
  for (const claim of [
    "losing",
    "costing you",
    "more customers",
    "more leads",
    "double your",
    "guarantee",
    "% more",
  ]) {
    expect(copy, `the check may not promise "${claim}"`).not.toContain(claim);
  }
});

/*
  **Lighthouse renames its audits, and the plain-English table rots
  silently when it does.**

  `lib/siteFindings.ts` maps an audit id to a sentence a contractor can
  read. Lighthouse 13 moved most of what actually fails to an
  `-insight` family — `render-blocking-insight` where there was
  `render-blocking-resources` — and the table, written against the older
  ids, went on working: every finding still rendered, still measured,
  still not invented. It just showed Lighthouse's developer titles
  instead. A visitor would have been told "Forced reflow" and "Network
  dependency tree".

  Nothing caught that. The e2e fixture was hand-written against the ids
  the table already knew, so it agreed with itself; the build, the
  types and every other test passed. It was found by spending one real
  API call and looking at what came back.

  So this runs against **a real recorded Lighthouse 13.6.0 response**,
  trimmed to its failing audits, and asserts the thing that actually
  broke: that what reaches the screen is the plain sentence, not the
  raw title. A rename fails this the next time it happens.
*/
import lighthouse13 from "./fixtures/lighthouse-13-example-com.json";
/* Static, not `await import()`: Playwright transpiles the imports it can
   see and hands a runtime `import()` of a .ts file straight to node,
   which answers "Unexpected token 'export'". */
import { findingsFrom } from "../lib/siteFindings";

test("real Lighthouse output is turned into plain English, not developer titles", async ({
  page,
}) => {
  const findings = findingsFrom(lighthouse13, 3);

  expect(findings.length, "the recorded run has six failing audits").toBe(3);

  for (const f of findings) {
    expect(
      f.means,
      `audit "${f.id}" ("${f.title}") has no plain-English entry, so the homepage ` +
        `would show Lighthouse's own developer wording to a visitor`,
    ).toBeTruthy();
    /* The sentence has to be a sentence, not the title wearing a full
       stop: "Forced reflow." would pass a bare truthiness check. */
    expect(f.means!.split(" ").length, `"${f.id}" needs a readable sentence`).toBeGreaterThan(4);
  }

  /* And the band shows `means` in preference to `title`, which is the
     step between having the sentence and a visitor reading it. */
  await page.route("**/api/site-check**", (route) =>
    route.fulfill({
      json: {
        finalUrl: "https://example.com/",
        scores: { performance: 100, accessibility: null, bestPractices: null, seo: 80 },
        findings,
      },
    }),
  );
  /* Back on `/`. This briefly pointed at `/lab/stage-home`, during the
     hours between the AI Studio design becoming the homepage (which
     dropped the band) and Meg asking for the band back. The homepage is
     where a visitor meets it, so that is where the promise is asserted;
     `/lab/stage-home` still renders its own copy and is not covered
     here, which is right for a lab route holding a retired design. */
  await page.goto("/");
  const band = page.locator("#check");
  await band.locator("#sc-url").fill("example.com");
  await band.getByRole("button", { name: /check my site/i }).click();

  await expect(band.getByText(findings[0].means!)).toBeVisible();
  await expect(
    band.getByText(findings[0].title, { exact: true }),
    "the raw Lighthouse title must not be what a visitor reads",
  ).toHaveCount(0);
});

/*
  **Every audit in the published Lighthouse 13 family has a sentence, and
  the list is written out here rather than derived.**

  The test above runs against one real capture, which proves the ids in
  *that* response are covered and says nothing about the rest of the
  family. A review bot found `modern-http-insight` missing, which is
  `uses-http2` renamed: a real failing audit on a real site, with no
  entry, that no capture of example.com would ever have surfaced.

  So the whole table from Chrome's Lighthouse 13 release notes is listed
  below, by hand. That is the point: a generated list would come from the
  same source as the code and agree with it, which is the mistake the
  hand-written fixture made. These sixteen are what the notes say
  Lighthouse serves, plus the two spellings only ever seen in a real
  13.6.0 response, and a rename that lands outside both still has to be
  caught by spending an API call and looking.

  It asserts through `findingsFrom` rather than reaching for the table,
  because what matters is the sentence arriving at a caller.
*/
const LIGHTHOUSE_13_INSIGHTS = [
  /* The 13.0 release notes, all sixteen rows. */
  "cls-culprits-insight",
  "document-latency-insight",
  "dom-size-insight",
  "duplicated-javascript-insight",
  "font-display-insight",
  "image-delivery-insight",
  "interaction-to-next-paint-insight",
  "lcp-discovery-insight",
  "lcp-phases-insight",
  "legacy-javascript-insight",
  "modern-http-insight",
  "network-dependency-tree-insight",
  "render-blocking-insight",
  "third-parties-insight",
  "use-cache-insight",
  "viewport-insight",
  /* Observed in the recorded 13.6.0 response and in no published table. */
  "cache-insight",
  "forced-reflow-insight",
  /* Mapped by `MEANS` but in neither the notes nor any capture taken here.
     Listed anyway, because the invariant this guards is "every id the table
     maps reaches a visitor as a sentence", and an id the table maps but the
     list omits is a mapping that can be deleted with the test still green.
     A review bot found exactly that hole, one commit after the list was
     added to close a hole of the same shape. */
  "inp-breakdown-insight",
  "lcp-breakdown-insight",
];

test("every audit Lighthouse 13 can report has a sentence a contractor can read", () => {
  /* One synthetic response where all of them fail at once. Nothing here
     is a measurement, so nothing is shown to anybody: it exists to ask
     the table a question about each id. */
  const everything = {
    audits: Object.fromEntries(
      LIGHTHOUSE_13_INSIGHTS.map((id) => [
        id,
        { id, title: `Developer title for ${id}`, score: 0, scoreDisplayMode: "metricSavings" },
      ]),
    ),
    categories: {
      performance: { auditRefs: LIGHTHOUSE_13_INSIGHTS.map((id) => ({ id })) },
    },
  };

  const findings = findingsFrom(everything, LIGHTHOUSE_13_INSIGHTS.length);

  expect(findings.length, "every listed audit is read as a finding").toBe(
    LIGHTHOUSE_13_INSIGHTS.length,
  );

  const naked = findings.filter((f) => !f.means).map((f) => f.id);
  expect(
    naked,
    `these audits would reach a visitor as Lighthouse's own developer wording: ${naked.join(", ")}`,
  ).toEqual([]);
});
