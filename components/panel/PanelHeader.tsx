import Link from "next/link";
import BookCall from "../BookCall";
import PaletteButton from "./PaletteButton";
import SiteNav from "../SiteNav";

/*
  PanelHeader — the V2 header, on the routes this site has not converted
  yet: /brightbase, /demo/*, /turnover, /welcome-book, /intake and the two
  legal pages. Six links, ⌘K, one call to action. Anything else belongs in
  ⌘K or the footer, not here (Meg: keep it calm).

  **Nov 26 2026: it is no longer the site's header.** The approved
  homepage has its own bar, and the six routes a visitor reaches from it
  now render that one too — see `components/stage/StageTopBar.tsx` for
  why, which is that two headers read as two websites. This one stays
  because seven routes still wear `.cp`, and it keeps the same six links
  so that converting another page changes how the bar looks and not where
  it goes.

  The links themselves moved to `lib/content.ts` as `siteNav` when the
  second component started rendering them: two copies of a nav is how a
  link quietly disappears from half a site. The record of why went with
  them, and on Nov 30 2026 the rendering followed, because two of the five
  items now carry a dropdown and two copies of a keyboard handler is the
  same failure one layer up. See `components/SiteNav.tsx`.
*/

export default function PanelHeader({
  current,
  bookHref,
  onMedia = false,
}: {
  current?: string;
  /*
    Where the header's "Book a free call" goes when no scheduler is set.
    Pages that render Contact leave it alone and keep the in-page scroll;
    /tools, /about and /work/[slug] have no form, so they pass
    "/?offer=call#contact" and the click reaches the homepage one.
  */
  bookHref?: string;
  /*
    **The homepage sits on moving video and nothing else does**, so this
    is opt-in rather than the default.

    Measured on the dive backdrop, this was the least readable text on the
    whole page by a distance: the nav runs across the full width at 14px,
    and the brightest part of the surface footage, the lit water, comes
    up directly behind it. `--cp-soft` over that sampled **1.84:1** where
    14px needs 4.5. It did not look obviously broken in a screenshot, which
    is how it survived the first pass, and it is the single worst contrast
    the page has ever shipped.

    The fix is a wash on the bar rather than a darker scrim on the whole
    backdrop. Darkening everything to rescue one strip is how the ocean
    went invisible the first time: the clip means luma 30 to 40, so there
    is very little headroom to spend globally, and all of it should go to
    the places text actually sits.
  */
  onMedia?: boolean;
}) {
  return (
    <header
      className={`relative z-10 flex flex-wrap items-center justify-between gap-4 px-6 py-5 lg:px-10 ${
        onMedia
          ? /* `cp-night` as well as the wash, and the wash alone was not
               enough. The bar's own type reads `--cp-ink` and `--cp-soft`,
               which in Daylight are navy: over a dark wash that is navy on
               near-black, so in the light theme the wordmark and half the
               nav went unreadable. `cp-night` re-points those tokens to
               their dark-theme values, which is what the class is for. */
            "cp-night bg-[rgba(5,7,11,0.55)] backdrop-blur-[6px] supports-[backdrop-filter]:bg-[rgba(5,7,11,0.42)]"
          : ""
      }`}
    >
      <Link href="/" className="flex items-center gap-2.5 text-[18px] font-semibold tracking-[-0.01em] text-[color:var(--cp-ink)] no-underline">
        <span aria-hidden="true" className="cp-mark grid h-8 w-8 place-items-center rounded-[9px] font-display text-[16px] font-bold text-white">
          M
        </span>
        Studio
      </Link>
      {/* The list, its dropdowns and their keyboard are shared with
          `StageTopBar`. The panel shell's own type size and colours are
          the `variant`, which is the only thing the two disagree about. */}
      <SiteNav variant="panel" current={current} />
      <div className="flex flex-wrap items-center gap-2.5">
        <PaletteButton
          label="Search the site or run a tool"
          className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-[10px] border border-[color:var(--cp-hairline-strong)] bg-[color:var(--cp-fill)] py-2 pl-3 pr-2.5 text-[13px] text-[color:var(--cp-muted)] transition-colors duration-150 hover:text-[color:var(--cp-ink)]"
        >
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <kbd className="cp-kbd">⌘K</kbd>
        </PaletteButton>
        <BookCall
          where="nav"
          fallbackHref={bookHref}
          className="rounded-[10px] bg-[color:var(--cp-ink)] px-4 py-2.5 text-[14px] font-semibold text-[color:var(--cp-on-ink)] no-underline transition-transform duration-150 hover:-translate-y-0.5"
        >
          Book a free call
        </BookCall>
      </div>
    </header>
  );
}
