# mlinx.studio (M Studio) — rules for Claude Code

The current roadmap is `docs/NEXT-LEVEL-HANDOFF.md`. Start there.

## Shipping
- Next.js 15 App Router, TypeScript, Tailwind. Deploys to mlinx.studio via Vercel on merge to `main`.
- One task per branch and PR; squash-merge. Never push to `main` directly.
- Before a PR: `npx tsc --noEmit` and `npx next build` pass. For visual changes, run `npm run build && npm run start` and screenshot affected pages at 1440px and 390px, and look at them.
- Commit as Megan Small with the GitHub noreply address already used in history (personal emails are rejected by push protection).
- **`npm run gem` sends the bulk reading to Gemini instead of paying Claude
  for it.** `scripts/gem.mjs "question" <files>` asks Gemini about files and
  prints the answer. The saving is in the *reading*: it pays when the input is
  large and the answer is short (sweeps, inventories, where-is-X-used, a long
  build log) and saves close to nothing when the answer itself has to be long,
  because that reply lands in Claude's context either way. It **only prints**,
  takes no `--out` and writes nothing: Gemini proposes, the diff is still made
  and read here, because cheaper tokens are not a reason to drop review.
  Needs `GEMINI_API_KEY` in the environment's settings.

## Never invent proof
- No made-up stats, testimonials, client names, logos, outcome numbers, addresses or phone numbers, anywhere, including demos and placeholders.
- `lib/content.ts` holds the real numbers; fields like `testimonial`, `metric` and case-study results render nothing until Meg fills them. Leave `TODO(Meg)` instead of writing your own.
- Screenshots in `public/shots/` must be real captures of real sites or systems. `scripts/art.mjs` generates art with the Gemini image API and **refuses to write into `public/shots/`** rather than trusting this line to be read: a generated picture of a dashboard in there is a fabricated screenshot of a product, and a week later nothing distinguishes it from a real capture. Art goes in `public/ocean/`.

## What the site sells — four categories, Nov 14 2026

`lib/content.ts` `services[]` is the single definition; everything else reads
it. **This was five, organised by discipline, and it is now four, organised by
what somebody arrived wanting.**

1. **Websites that bring work in** — a site somebody can hire you from.
2. **Turning visitors into booked work** — quotes, estimates, online booking.
3. **Custom software** — the app a business runs on.
4. **Getting your tools to talk** — integrations, CRM setup, data migration.

Two things changed and both are worth keeping written down. "CRM & platform
setup", "Data migration & cleanup" and "Integrations & automations" were three
services and one complaint: *my systems do not talk and I keep typing the same
thing twice.* They are one category with the detail in `kinds`. And **leads was
missing entirely** — the thing Meg names first when asked what she sells, with
real work behind it already (Instant Estimate, the booking flow, half the free
tools), and no category carrying that word.

**`WorkItem.category` is deliberately not `WorkItem.tier`.** `tier`
(`site`/`product`/`private`) answers "can a visitor go and look at it".
`category` answers "what is this proof of". Sorting the work by `tier` sorted
it by whether Meg could share a URL, which is not a thing a buyer cares about,
and filed three of her strongest builds under a word meaning *you cannot have
this*.

`components/panel/ServiceRouter.tsx` is the one place the homepage asks a
visitor what they came for. The project count under each door is computed from
`work`, never written by hand, and
`e2e/smoke.spec.ts` asserts it against the same source — a count is a claim
about evidence, which is the first rule on this page.

## Voice and copy
- **Nov 14, 2026: no "I" either.** This said *write in first person ("I", "my"), not "we/our"* — the "we" half stands, because a solo founder writing as a company is the oldest small-business tell there is. Meg then asked for the "I" to go too, and the replacement is not a third pronoun: **write about the reader and the work, not the maker.** "I design and build websites" became "Websites, web apps and custom tools for small businesses." It is better copy for the same reason it was asked for: a visitor is deciding about themselves, not about Meg. Where attribution is genuinely needed, name her or M Studio. The About page is the one place a human voice may still be worth keeping; raise it rather than assume.
- Use commas or periods instead of em dashes in user-facing copy.
- US spelling. Location line: "Southern Maine · clients anywhere."
- Lead with websites, web apps and full-stack builds; integrations and automation come second.

## Design and motion
- Show the work. Every section either shows something real she built, lets the visitor use it, or asks them to start a project.
- Nov 1, 2026: Meg chose a new direction, "V2": a one-screen control-panel homepage, scoped to `.cp` in `app/globals.css` (see `components/ControlPanel.tsx`). This replaced the Oct "keep the current look" rule. Build everything in the `.cp` palette and tokens, not a third style. JetBrains Mono only for real code or data.
- **Nov 24, 2026: Harbor is the default and this section is read in that light.** What follows was written on Nov 14 when the site served cream, and it is kept because the token discipline in it still governs — but the premise at the top of it is out of date, and reading it as current is how somebody proposes a palette change the site does not want.

  `middleware.ts` has sent `x-theme-default: dark` for every route since Nov 20, at Meg's word, "after she picked out three dark cinematic sites in a row and said so plainly", and `app/layout.tsx` reads that header before first paint. **Near-black is what a visitor gets; Daylight is the opt-in in ⌘K.** Rendered side by side on Nov 24, this site serves `rgb(8,7,12)` and likeakinginc.com, the reference Meg keeps naming, serves `oklch(0.06 0.008 260)`: the same black.

  The Nov 14 reasoning below was not wrong when it was written, and the rules it produced are still right — a colour that follows the theme is a token, and a change is looked at in both themes before it ships. Only its first sentence has expired. It cost real time on Nov 24: it nearly produced a proposal to take the site light, and it is the reason a Daylight-only hero poster sat where the default theme shows nothing.

- **Nov 14, 2026 (superseded premise, live rules): V2 was light.** Meg's buyers are contractors, admin firms and service businesses, and near-black with neon reads as a developer tool to them rather than as somebody who will build their business a site. The aurora stays, as **accent rather than canvas**: the Daylight branch is a cream `#f7f4ef` ground, white cards, navy ink, with violet/teal/pink at roughly a third of the old opacity.
  - **The panel once ignored the theme entirely.** Middleware then sent `light` for every route (it sends `dark` now) and the pre-paint script in `app/layout.tsx` set it, but `.cp` hardcoded `background:#08070c` with no light branch, so every page wearing the panel was dark whatever the theme. Daylight is now a `:root[data-theme="light"] .cp` branch at the foot of `globals.css`; Harbor survives as a real choice in ⌘K, and the two are checked together.
  - **Two tokens had their ratios measured against the old ground**, and would have shipped as the third instance of the #115 / #118 failure. `.cp .text-signal` and `.marker` were already pointed at `--cp-violet-ink` in Daylight, with a comment quoting 9.25:1 — true against `#08070c`, about 2.1:1 on cream. The tokens are re-pointed per theme rather than the selectors rewritten, so that comment's logic still holds.
  - **Colour that follows the theme is a token, and that now includes borders and fills.** Twenty-five hardcoded `border-white/…` and `bg-white/…` values were invisible-by-design on near-black and grey smears on cream; they are on a two-step scale (`--cp-hairline`, `--cp-fill`, each with a `-strong`). `--cp-on-ink` exists because a button filled with `--cp-ink` had its label hardcoded `#08070c`, which went navy-on-near-black the moment ink became navy. `--cp-well` and `--cp-scrim` are the same story for the product screenshots.
- **Nov 25, 2026: Meg reversed the calm rule, in her own words.** This said *one orchestrated moment per page; no fade-up on every section*, written when she found the first V2 cut too busy. She then asked, repeatedly and plainly, for the site to move the way likeakinginc.com does, and for her own clips and art to carry it. Measured on that reference rather than guessed at: one looping hero video, seven canvases, and an animation or transition on **352 of its 1192 elements**. A single moving hero over an otherwise static page is what this site had, and it is why it still read as a static page with a video on top.

  So the homepage now carries a hero loop, a page-wide drift canvas and a reveal on every section below the fold. What is kept from the old rule is none of its taste and none of its prescriptions: the page moves, and how it moves is a design call made each time rather than a rule set.

- **Nov 26, 2026: the homepage is a different page, and the paragraph above
  describes the one it replaced.** It is kept for the account of how the
  decision was made; its inventory has expired. The drift canvas is gone
  with the page that carried it, and "a reveal on every section below the
  fold" is now the `.stage` block's business rather than `.cp`'s.

  **How it was decided is the part worth keeping.** Six rounds of editing the
  old homepage one section at a time took Meg from "jumbled and chaotic and
  redundant" to "going in circles or a maze" to "I don't like any of it." The
  method was the fault: every round asked her to judge a design from a
  description or a diff. What worked was three complete homepages, built from
  `lib/content.ts` with her real prices and her own art, published as pages
  she could open on her phone and scroll. She picked one by looking at it, in
  one message, after a day of not being able to. **Build the thing before
  asking which thing.**

  **`.stage` is the live homepage system and `.cp` is not.** The chosen design
  was ported nearly verbatim into a `.stage` block rather than re-interpreted
  into utilities, which is deliberate: re-interpreting is how a design drifts
  away from the thing that was approved. Its tokens keep their own names
  (`--ink`, `--acc`, `--ease`, `--gut`, `--maxw`).

  **`.cp-inner` is how the rest of the site follows, and six routes already
  have.** The token block answers to `.stage, .cp-inner`, so the design's
  values still have exactly one author, and `.cp-inner` re-points every
  `--cp-*` and legacy `--color-*` token at them. `/services`, `/tools`,
  `/marketplace`, `/about`, `/catalog` and `/work/[slug]` carry
  `class="cp cp-inner"`. `.cp` itself was left untouched on purpose: that is
  why the twelve routes still outside the pass are visually unchanged rather
  than half-converted, and converting one is adding the class and swapping
  the header, not a rewrite.

  **Daylight is dropped on the converted pages and kept on the rest.**
  Leaving an inner page cream while the homepage has no light branch would
  only move "a different website one click later" from the typeface to the
  theme. Turning Daylight off site-wide is a product decision about a control
  Meg uses, so it was not taken here. Watch for the specific trap this
  uncovered: five rules keyed on *the theme* when they meant *the ground
  under this element is light*, and inverted themselves the moment a page
  stopped following the theme.

  **One header, `components/stage/StageTopBar.tsx`, on every converted
  route**, with `PanelHeader` still serving the rest and both reading
  `siteNav` from `lib/content.ts`. Two copies of a nav is how a link quietly
  disappears from half a site. It names the current page beside the wordmark
  and marks the active item; on the homepage, which has no title above the
  hero, it names the band crossing the middle of the screen instead. **Its
  phone menu is not decoration:** before it, at 390px the bar held a
  wordmark, a search affordance and a button, and the whole site was
  unreachable from the header on the devices most of Meg's buyers use. A test
  opens that menu and follows a link rather than asserting it rendered.

  Two things a future change has to know. **Daylight does not reach the
  homepage**: there is no `[data-theme="light"] .stage` branch, because the
  design is one near-black world. That is a real exception to the
  both-themes rule below, taken with Meg's sign-off, and it does not
  generalise to anything else. And **a pile of components have no caller**;
  this paragraph used to name nine and the number is now kept by
  `scripts/orphans.mjs` instead, for the reason below. They were left in
  place rather than deleted inside a port; deleting one is its own change,
  with `seam-check-before-removal` applied to each.
- **Dec 4, 2026: the homepage's art is scenes, and the background layer it
  replaced is deleted.** Meg's verdict on that layer was "you never use it the
  right way up there": one clip fixed behind the whole page at `opacity: .4`
  under `brightness(.46) saturate(.5)`, whose own comment already conceded it
  "read as a dark smudge rather than a shot". The answer was not a better
  smudge. `components/home/Scene.tsx` frames her own footage and her Adobe
  cut-outs as pictures down the scroll, at full strength, with nothing written
  over them, and `app/page.tsx` spends them one at a time.

  **It was chosen the way the homepage was chosen**, which is the method this
  file already records: three complete candidate backgrounds, built and
  published at `/lab/bg-film`, `/lab/bg-band` and `/lab/bg-scenes`, and she
  picked one by looking at it in one message. `Scene.tsx` is a near-verbatim
  copy of the chosen page rather than a tidier re-interpretation, for the same
  reason the homepage was ported verbatim: re-interpreting is how a design
  drifts away from the thing that was approved.

  Three rules travelled with the code and each is load-bearing. **One thing
  moves at a time**, which is what `SceneClip`'s 0.45 threshold buys over the
  usual "any corner is visible". **Under `reduce` the `<video>` is not
  rendered**, not paused and not hidden, because a paused video still costs
  the decode somebody asked to avoid; the poster is the frame's background so
  the scene still reads. **A phone never downloads a cut-out** — `display:
  none` does not stop a fetch, measured here at 340KB, so the `<picture>`
  offers the file only above `shell` and the `<img>` falls back to a 43-byte
  transparent GIF. The clips deliberately stay on a phone, because they are
  content here rather than decoration.

  **Two rounds of "cheesy" are worth keeping, because the first fix was the
  same mistake moved sideways.** A painted still used as a full-width divider
  between two business sections is a screensaver, so it went. The octopus
  cut-out had a band of its own, centred, slowly rotating; pushing it to the
  right edge did not help, because a creature alone in 600px of black with
  nothing anchoring it is a decorative interstitial however it is aligned. It
  is atmosphere for a real section now, cropped off the lines band's top-right
  corner, behind the cards and `pointer-events: none`. Centring, then
  edge-aligning, then giving it a job is the shape of that lesson. The
  rotation is gone from `sc-float` and the drift is a third of what it was: a
  cut-out rocking 2.2 degrees over eleven seconds is a mascot waving.

  **`Ambient` and `HeroSprites` are deleted**, which is why the nine above are
  still nine. Removing them is also the clearest instance of the seam rule
  paying for itself in the direction nobody expects: a grep for their names
  found nine files each and every hit was prose, a comment citing the
  component as the origin of a rule, while an import search found no caller at
  all. What actually depended on them was CSS and citations. Deleting a
  component means deleting its rules, including the ones nested inside media
  queries that a block-level sweep misses, and re-pointing the comments that
  credit it — the 340KB measurement now cites `Scene.tsx`, which is the
  component that has to keep the rule.

  **Nine smoke tests asserted on the layer the port removed**, and that is
  the part a port is most likely to get wrong. They were re-pointed rather
  than deleted, because every promise still holds, and two notes came out of
  it. The scene tests have to scroll first, since a scene starts only when it
  owns the screen and a test that forgot would read as "nothing ran it" rather
  than as its own bug. And "nothing on the wire before a scroll" stopped being
  a filename exemption: at 1440x900 the first scene is 49% visible at scroll 0
  and correctly loads, at 700px tall it is 21% and does not, so an exemption
  by filename would have been a rule about the CI runner's window. The check
  is now the rule itself — anything fetched has to be a clip whose frame is on
  screen.
- **Dec 5, 2026: the dead-component count is measured, because written down
  it went stale in the direction that misleads.** The paragraph above said
  nine and named them. Measured by walking imports from the app router's
  entry files, it is **fifty-three of a hundred and twenty-five**. The same
  paragraph said `PanelHeader` was "still serving the rest" of the site;
  `PanelHeader`'s only importer is `OceanHero`, which is itself unreachable,
  so it serves nothing. `StageTopBar` has quietly spread past the six routes
  recorded above, `/turnover` and `/pricing` among them.

  None of that was a bug and none of it failed anything, which is the point:
  a number a person maintains by hand describes the day it was typed, and
  the next reader takes it as current. `scripts/orphans.mjs` prints the list
  so it can be re-measured rather than re-guessed, and its header carries
  what it cannot see — it follows static specifiers only, so a component
  reached by a computed path or by a string in a config would be reported as
  dead and is not. There are none of those here today, checked rather than
  assumed.

  **Its output is a list to check, not a list to delete**, and the `Ambient`
  and `HeroSprites` removal is why. The seam that bites is not a missed
  caller: a grep for those two names found nine files each and every hit was
  prose, a comment citing the component as the origin of a rule, while what
  genuinely depended on them was their CSS and those citations. Deleting the
  other fifty-three is a real change somebody should want, not a tidy-up to
  slip into an unrelated branch.
- **Dec 5, 2026: Meg built a homepage herself, in Google AI Studio, and it
  is ported at `/lab/studio`.** `mlinx-studio.ai.studio` is a complete
  alternative homepage she made and then asked for. That is the strongest
  version yet of this file's own method: the previous homepage was chosen
  by looking at three built candidates, and this one was chosen by her
  building it. Ported close to verbatim for the reason the November port
  gives, and `components/studio/StudioHome.tsx` carries what changed.

  **Two faces are self-hosted because the design is the type.** Bricolage
  Grotesque and Plus Jakarta Sans, fetched once by hand into `app/fonts/`
  like every other face here. `next/font/google` fetches at build time and
  has failed this build twice, so adding them the obvious way would have
  reintroduced a scar already recorded in `app/layout.tsx`.

  **The flip cards are Meg's idea and they are the honest answer to a real
  problem.** The AI Studio page puts generated reef art on cards that name
  products, which is the fabricated-proof failure wearing a card instead of
  a filename. Her fix was better than deleting the art: make it a cover and
  put the real capture one flip behind it. Three rules came out of building
  it. **A card only flips if there is something real on the back** — two of
  the seven `marketItems` have no capture, so they get no flip affordance,
  because the affordance is itself the claim, which is `siteNav`'s missing
  Website Templates door one surface over. **The front says "Cover art" and
  the back says "Real screen"**, because a visitor who never flips must not
  come away thinking a jellyfish was a dashboard, and that line is the one a
  tidy-up deletes. And **the flip is a click on a real button, never hover**,
  with no 3D rotation under `reduce`.

  **The calculator quoted prices that do not exist**, which is the find worth
  keeping. Its "Live Estimate Summary" offers $2,400, $3,600, $4,200 and
  $5,800 with add-ons, prints a $5,150 total and a "~5 WEEKS" timeline, and
  none of those figures is anywhere in `lib/content.ts`, whose real fixed
  prices are four ranges from $250 to $900. A working calculator is the most
  convincing possible place to break the first rule on this page, and it was
  aimed at a contractor on the screen where they decide whether to call.
  `ScopeBuilder` parses the real ranges rather than retyping them, answers
  with a range, lists anything bigger as quoted to scope, and prints no
  timeline at all. **The guard for it is asserted on the money and was
  proved by planting the live page's own $2,400 and watching it fail** —
  every dollar figure rendered has to exist in `lib/content.ts`.

  **The port also tried to render `marketItems` prices, and that array says
  not to.** Its own comment records that it is dormant, that nothing reads
  its `price` strings today, and that the early-client rate is named only
  where `earlyClientRateOpen` can reach, precisely so a future caller does
  not wake a conditional claim without knowing it needs gating. This was
  that future caller, arriving five days later (the warning is dated
  Nov 30) exactly as predicted. The
  cards show a spec link instead, which is what the design did anyway.

  **Swapping it in turns 29 smoke tests red, and that is the real finding.**
  About half are promises rather than selectors, and two of them are
  product decisions rather than bugs: `the homepage states no price and
  claims no volume` says in its own words "while prices are off the site",
  and `every picture on the homepage is a real capture of something real`.
  This design reverses both. A third was a regression the port caused and
  has since been fixed: it linked to /contact instead of embedding the
  form, so three tests about submitting had no form. **The page stays at a
  route until those two are answered**, because leaving it live and the
  suite red is what the merge rule forbids, and quarantining the tests that
  disagree with a redesign is how a promise gets dropped without anybody
  deciding to drop it.

  **`Contact` grew a third shell and the form came out of the shells.** That
  file defends two shells rather than variant-driven class names, and it
  still should: a shell is chrome. The field list is not. `EnquiryBody` is
  now rendered by all three, so they cannot disagree about what the form
  collects. The extraction dropped the block's JSX braces and put
  `status === "success" ? (` on the page as literal text, which the build
  caught, and the four tests already covering this form on the live
  homepage are what made the refactor safe to attempt at all.

- **Dec 5, 2026 (same day, later): it is the homepage, and the two
  product decisions above are answered.** Meg: "make it the homepage,
  prices and art are fine". `app/page.tsx` renders `StudioHome`; the
  November homepage lives at `/lab/stage-home`.

  **The 29 red tests are the part worth reading.** None was deleted and
  none was quarantined. Fifteen guard components the swap orphaned
  (`Scene`, `WorkGrid`, `SiteCheckBand`, `ProductLines`) and follow them
  to the route that still renders them, which is the whole reason that
  route exists: a clip that keeps decoding after it leaves the screen is
  a bug wherever it lives. Two are the promises Meg reversed, and
  **rewriting them rather than removing them is the rule**, because a
  rule that is merely removed is a rule nobody decided to stop keeping.

  *No price* became **every price on the page exists in `lib/content.ts`**,
  which is the stronger half of what the old rule was protecting. "No
  price" was only ever a line that could be drawn exactly while prices
  were off the site; the thing underneath it is the first rule on this
  page, and the AI Studio calculator is exactly how that gets broken.
  The volume-claim sweep is untouched. *Every picture is a real capture*
  became the **cover-art rule**: every asset is a capture under
  `/shots/` or studio art under `/ocean/` and exists on disk, a card
  showing art says "Cover art", a card showing a capture says "Real
  screen", and **the work section is still captures only** — the
  original rule, unweakened, in the one place the page claims work it
  did. Both were proved by breaking them: the live page's own $2,400
  planted in a heading, and art planted in the work grid.

  **It first failed on an honest number**, `studioStats`' "$0 to scope,
  nothing binding", which the allowed-set had not swept. That is the
  useful direction for a guard like this to be wrong in.

  **Clearing the rest found four real bugs, not stale selectors**, which
  is the argument for re-pointing a test instead of deleting it.
  The phone menu rendered `siteNav`, the bar's four-item list, rather
  than `siteMenu`'s seven, so Services, Demos, BrightBase and About
  could not be reached from the header at any width — "a link quietly
  disappears from half a site", reached by reading the wrong array
  rather than by keeping two copies. The header's two navs had the
  site's own accessible names swapped, so a screen reader user crossing
  from `/` to `/services` heard the same two regions change names. The
  filter row listed its five buttons by hand, so a fifth
  `ServiceCategory` would have had no door and nothing would have
  failed; it is built from `services` through a
  `Record<ServiceCategory, string>`, which makes a new category a type
  error at the point somebody has to name it. And work cards showed a
  free-text tag and never their category, so pressing "Websites"
  narrowed the grid with nothing on screen confirming what it had
  narrowed *to*.

  **`.menubtn` is shown at every width here, which inverts
  `globals.css`'s rule and is deliberate.** Elsewhere it is hidden above
  860 because the bar carries the full link row there. This bar's row
  carries four doors and its menu carries seven, so hiding it put the
  desktop in the same position the 390px bar was once in. Two ways to
  four of the places beats one way to four of the seven.

- **Dec 6, 2026: the site check is back on the homepage, at Meg's word,
  and putting it there found two things worth more than the section.**
  The AI Studio design has no equivalent, so `SiteCheckBand` dropped off
  `/` when that design went live and lived only at `/lab/stage-home`.
  It is a working tool a visitor points at their own site, which is the
  strongest form of this file's "show the work" rule: not a picture of
  something built, something they use.

  **`SiteCheckBand` is reused, never reimplemented.** Everything about
  what it may *say* keeps one author, including that no finding is
  invented and that Lighthouse's developer titles never reach a visitor.
  `.std` supplies only the chrome, written from scratch rather than
  inherited, because `app/home.css` styles the same class names for
  `.stage` against different tokens.

  **Seven `.sc-*` rules in `home.css` were unscoped, in a block whose own
  comment opens "Every selector here is scoped `.stage`".** They worked
  because the reset that forced the scoping only bites `p` and `h3`, and
  those seven dress spans and an input. Nothing failed and nobody
  looked. Mounting the component a second time is what surfaced it: the
  band came up half wearing another design's clothes, which is the
  half-converted failure recorded above. **A stale claim in a comment is
  this file's commonest bug, and it is cheapest to find the day somebody
  relies on the claim.**

  **`siteCheckConfigured()` was called inside `StudioHome`, which is
  `"use client"`.** `process.env.PAGESPEED_API_KEY` does not exist in a
  browser bundle, so the gate returned false on every render and the
  section Meg had just asked for silently never appeared. The build was
  clean, types passed, no test could see it, and it was found by looking
  at the page. It is read in `app/page.tsx` and passed down as a
  boolean.

  Two things to take from that. **It failed closed, which is luck rather
  than design**: the same mistake on a gate that opens on a missing
  value would have put a form onto a page that cannot answer it, which
  is exactly what `siteCheckConfigured` exists to prevent. And a gate
  whose answer depends on a secret belongs on the server, so the client
  learns whether a feature is available and nothing about the key.

- **Dec 6, 2026: CI was red on #196 for two pushes while the suite passed
  locally, and the reason is structural rather than a flake.** GitHub
  Actions tests the **merge** of `main` and the branch, not the branch.
  `main` had taken #195, a Lighthouse 13 fix whose test drives the site
  check band on `/` — the one route this branch had just moved it off.
  Neither side was wrong alone, and both were green alone.

  **A green local suite says nothing about a branch whose base has
  moved.** Merge the base in and re-run before believing a local pass,
  and read a CI failure against the merge rather than against the diff.
- **Motion is a design decision, not a rule set.** Nov 30, 2026: this was four
  bullets prescribing which properties may animate, how many milliseconds each
  kind of transition gets, one easing curve for the whole site, and that
  anything looping had to stop the moment it left the screen. Meg asked for all
  of it to go, in those words. Judge a moving thing by looking at it on the
  page, not against a table of numbers.
- **Reduced motion is the one thing that stays, and it is accessibility rather
  than taste.** Under `prefers-reduced-motion: reduce` a visitor gets the end
  state, and the hero video is removed rather than paused, because a paused or
  transparent video still costs the decode they asked to avoid.
- **Measure, then look at it.** The drift canvas shipped twice as an animation
  nobody could see: first too faint at 2,480 painted pixels out of 5.2 million,
  then invisible at 25,615 because `.cp` has an opaque background and creates no
  stacking context, so a fixed canvas at a negative z-index resolved against the
  root and painted *behind* the page. The instrumentation said it was working
  both times. For anything visual, prefer a test that asks whether the screen
  changed over one that asks whether the code ran.
- A colour that must follow the theme is a token, never a hardcoded value, and
  a change gets looked at in both themes before it ships. This has broken in
  both directions: #115, a chip hardcoded dark that rendered white-on-white in
  Harbor, and #118, illustrations drawn in white that vanished when the site
  moved to a light default. Neither showed up in a build, a test or a
  Lighthouse run; both were only visible by looking.
