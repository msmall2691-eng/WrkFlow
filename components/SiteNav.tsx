"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { siteNav, type NavNode } from "@/lib/content";
import { OFFSITE_TOOLS, TOOLS } from "@/lib/tools";

/*
  The site's nav list, rendered once.

  **Why this is a component and not two loops.** `StageTopBar` dresses the
  homepage and the converted routes, `PanelHeader` dresses the seven that
  still wear `.cp`, and until Nov 30 2026 each wrote its own `nav.map`.
  That was survivable while a nav item was a link and nothing else. With
  two of the five items carrying a dropdown, it would have meant two
  copies of the open state, the Escape handler, the arrow keys and the
  focus return — which is the same failure `siteNav` was moved to
  `lib/content.ts` to avoid, one layer up: a keyboard fix landing on half
  a site.

  `variant` is the only thing the two mounts disagree about, and it is
  clothes rather than behaviour: `.stage`'s rules are CSS in
  `app/globals.css`, the panel's are utilities, and neither shell has an
  opinion about what the keyboard does.

  **The keyboard contract, because a dropdown that only answers a mouse
  is a dropdown that is not there for a lot of people.** The parent is a
  real `<button>`, so Enter and Space open it without a key handler to get
  wrong. On top of that: ArrowDown opens and lands on the first row,
  ArrowUp opens and lands on the last, ArrowDown/ArrowUp walk the rows,
  Home and End jump the ends, Escape closes and puts focus back on the
  button it came from, and moving focus out of the group closes it. Focus
  is never moved anywhere that is not visible, and nothing here suppresses
  a focus ring.

  **The parent is a button and the panel's first row is the link.** The
  obvious shape is a link that also opens on hover, and it cannot be
  operated: Space scrolls the page instead of opening, and a keyboard
  visitor who presses Enter has navigated away from the menu they were
  trying to read. So `Catalog` opens a panel whose first row is
  "Everything" to the same `/catalog`, and the destination is one keypress
  further rather than unreachable.

  Nothing animates but the panel's entrance, which is opacity and
  transform on the site's one curve with the reduced-motion branch showing
  the end state. See `.animate-menu-in` in `app/globals.css`.
*/

type Variant = "stage" | "panel";

const CLASS: Record<Variant, { nav: string; link: string; on: string; off: string }> = {
  /* `.stage .topnav a` carries everything: colour, the hairline that
     grows on hover and marks the current page, the type size. */
  stage: { nav: "topnav", link: "", on: "on", off: "" },
  panel: {
    nav: "hidden flex-wrap items-center gap-3.5 text-[14px] md:flex lg:gap-6",
    link: "no-underline transition-colors duration-150 hover:text-[color:var(--cp-ink)]",
    on: "text-[color:var(--cp-ink)]",
    off: "text-[color:var(--cp-soft)]",
  },
};

function Dropdown({
  node,
  variant,
  active,
}: {
  node: NavNode;
  variant: Variant;
  active: boolean;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  /*
    **Is the pointer inside the group right now, and it is load-bearing.**
    Hover opens the panel, so by the time a mouse click lands the panel is
    already open and a plain toggle closes it again: press the word and
    nothing appears, which is exactly what it looked like in the browser.
    A click while hovering therefore means "open" rather than "toggle",
    and leaving the group is what closes it for a pointer. A keyboard
    never sets this, so Enter and Space still toggle.
  */
  const hovering = useRef(false);
  const button = useRef<HTMLButtonElement>(null);
  const c = CLASS[variant];
  const items = node.items ?? [];

  /* Focus leaving the group closes it, and so does a click outside. Both
     are on the group rather than the document's `focusin`, so a visitor
     tabbing forward out of the last row closes it on the way past. */
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      const t = e.target as Node | null;
      if (t && !box.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("focusin", away);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("focusin", away);
    };
  }, [open]);

  const rows = () =>
    Array.from(box.current?.querySelectorAll<HTMLAnchorElement>("a[href]") ?? []);

  /* Open, then move focus on the next frame: the rows do not exist in the
     DOM until the panel renders, so focusing "the first row" in the same
     tick focuses nothing and the arrow key reads as dead. */
  const openAt = (where: "first" | "last") => {
    setOpen(true);
    requestAnimationFrame(() => {
      const r = rows();
      (where === "first" ? r[0] : r[r.length - 1])?.focus();
    });
  };

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) button.current?.focus();
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      if (open) {
        e.stopPropagation();
        close(true);
      }
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Home" || e.key === "End") {
      e.preventDefault();
      if (!open) {
        openAt(e.key === "ArrowUp" || e.key === "End" ? "last" : "first");
        return;
      }
      const r = rows();
      if (!r.length) return;
      const at = r.indexOf(document.activeElement as HTMLAnchorElement);
      const next =
        e.key === "Home"
          ? 0
          : e.key === "End"
            ? r.length - 1
            : at < 0
              ? 0
              : (at + (e.key === "ArrowDown" ? 1 : r.length - 1)) % r.length;
      r[next]?.focus();
    }
  };

  return (
    <div
      ref={box}
      className={variant === "stage" ? "navgroup" : "relative"}
      onKeyDown={onKey}
      /* Hover opens it as well, for the pointer. It is additive: every
         path in and out of the panel works without it. */
      onMouseEnter={() => {
        hovering.current = true;
        setOpen(true);
      }}
      onMouseLeave={() => {
        hovering.current = false;
        setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        className={
          variant === "stage"
            ? `navtop${active ? " on" : ""}`
            : `${c.link} ${active ? c.on : c.off} inline-flex cursor-pointer items-center gap-1 bg-transparent`
        }
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => (hovering.current ? true : !v))}
      >
        {node.label}
        <span aria-hidden="true" className={`caret${open ? " up" : ""}`}>
          <svg width="9" height="6" viewBox="0 0 9 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M1 1.5 4.5 4.8 8 1.5" />
          </svg>
        </span>
      </button>
      {open && (
        <div
          id={id}
          className={
            variant === "stage"
              ? "navpanel animate-menu-in nav-bridge"
              : "nav-bridge animate-menu-in absolute left-0 top-full z-20 mt-2 grid min-w-[232px] rounded-[10px] border border-[color:var(--cp-hairline-strong)] bg-[color:var(--cp-well)] p-1.5"
          }
        >
          {items.map((it) => (
            <Link
              key={it.label}
              href={it.href}
              className={
                variant === "stage"
                  ? "navrow"
                  : "rounded-[7px] px-3 py-2.5 text-[14px] text-[color:var(--cp-soft)] no-underline transition-colors duration-150 hover:text-[color:var(--cp-ink)]"
              }
              onClick={() => close(false)}
            >
              {it.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function SiteNav({
  variant,
  nav = siteNav,
  spy = false,
  section = null,
  current,
}: {
  variant: Variant;
  /** Defaults to the one list. A caller passes nothing in practice. */
  nav?: readonly NavNode[];
  /** The page follows its own in-page anchors and names the one being read. */
  spy?: boolean;
  /** That anchor, e.g. "#work". */
  section?: string | null;
  /** The href of the page being read, where the shell already knows it. */
  current?: string;
}) {
  const c = CLASS[variant];
  const pathname = usePathname();

  /*
    **The free tools get their own rows, because a top-level link to
    them was not the same as reaching them.**

    Meg's words on Dec 1 2026: the tools are "stuck in a category and a
    million menus". Both halves were true at once and they hid each
    other. The nav had a "Free tools" link, which looks like access, and
    it landed on a page where nine tools sit inside a switcher; the
    catalog listed them as a single card, "9 free business tools",
    filed under Marketing Tools. So the one thing on the site a visitor
    can use without talking to anybody took three clicks and a guess,
    while the bar appeared to offer it in one.

    Expanding the node here rather than in `lib/content.ts` is forced
    rather than preferred: `lib/tools.ts` already imports `forRentals`
    from `lib/content.ts`, so naming the tools there would be a cycle.
    This is the one place that renders the nav, so it is also the one
    place that needs to know.

    The rows are read from `TOOLS` and `OFFSITE_TOOLS`, the same pair
    `FREE_TOOL_COUNT` is counted from, so the bar cannot come to offer
    a different set from the one the page has — the drift that had the
    catalog card claiming eight and linking seven of nine. The parent
    still goes to /tools, so the link that worked before works
    unchanged.
  */
  /*
    Matched on the node, not on `nav === siteNav`. The identity check
    was the first version and it was quietly wrong: `PanelHeader` and
    `StageTopBar` are server components that hand this list across the
    RSC boundary, where it is serialised and comes back a different
    object. So the menu appeared on the homepage and silently did not
    on /catalog and the other converted routes — the test caught it,
    reading the dropdown as missing.
  */
  const expanded: readonly NavNode[] = nav.map((n) =>
    n.href === "/tools" && !n.items?.length
      ? {
          ...n,
          items: [
            { href: "/tools", label: "Browse all tools" },
            ...TOOLS.map((t) => ({ href: `/tools?tool=${t.id}`, label: t.label })),
            ...OFFSITE_TOOLS.map((t) => ({ href: t.href, label: t.label })),
          ],
        }
      : n,
  );

  /*
    **`isHere` is computed in here rather than handed in**, which is not a
    style choice: `PanelHeader` is a server component, and a function
    cannot cross that boundary. So the two shells pass the facts they have
    — a `current` href, or the spied section — and the one answer is
    derived here from them and from the path.
  */
  const isHere = (href: string) => {
    if (href.startsWith("#")) return section === href;
    if (href.startsWith("/#")) return spy && section === href.slice(1);
    if (current) return current === href;
    return pathname === href || pathname.startsWith(href + "/");
  };

  /*
    **Only the first match is marked, because two items share an href.**
    "Catalog" and "Industries" both land on /catalog — the second is a
    door into the same page's industry filter, not a page of its own — so
    marking every match would put the current-page underline under two
    items at once and say the visitor is in both.
  */
  const at = expanded.findIndex((n) => isHere(n.href));

  return (
    <nav className={c.nav} aria-label="Main">
      {expanded.map((n, i) =>
        n.items?.length ? (
          <Dropdown key={n.label} node={n} variant={variant} active={i === at} />
        ) : n.href.startsWith("#") ? (
          <a
            key={n.href}
            href={n.href}
            aria-current={i === at ? "true" : undefined}
            className={`${c.link} ${i === at ? c.on : c.off}`.trim()}
          >
            {n.label}
          </a>
        ) : (
          <Link
            key={n.href}
            href={n.href}
            aria-current={i === at ? "page" : undefined}
            className={`${c.link} ${i === at ? c.on : c.off}`.trim()}
          >
            {n.label}
          </Link>
        ),
      )}
    </nav>
  );
}
