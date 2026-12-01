"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toggleTheme } from "@/lib/theme";
import { industriesPresent, industryLabels, listedItems, typeLabels } from "@/lib/catalog";

/*
  CommandPalette — a ⌘K / Ctrl-K launcher.

  A small signal that this studio builds real software: fuzzy-search the site,
  jump to any section, fire the primary actions (start a conversation, email,
  run the automation demo). Keyboard-first, accessible, no dependencies.
*/

type Command = {
  id: string;
  label: string;
  hint?: string;
  group: string;
  keywords?: string;
  run: () => void;
};

/*
  Where a section lives when it is not on the current page. The homepage is
  a one-screen panel now, so most of these sections are their own pages; a
  command should still land somewhere real instead of doing nothing.
*/
const ELSEWHERE: Record<string, string> = {
  services: "/services",
  pricing: "/services",
  approach: "/services",
  meg: "/about",
  marketplace: "/catalog",
};

function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (el) {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    return;
  }
  window.location.href = ELSEWHERE[id] ?? `/#${id}`;
}

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setIndex(0);
  }, []);

  const commands = useMemo<Command[]>(() => {
    const go = (id: string) => () => {
      close();
      scrollToId(id);
    };
    return [
      { id: "top", label: "Home", group: "Navigate", keywords: "hero start top", run: go("top") },
      { id: "services", label: "Services", group: "Navigate", keywords: "what we do offerings websites tools plugins", run: go("services") },
      {
        id: "tools",
        label: "Free tools",
        hint: "↗",
        group: "Navigate",
        keywords: "tools quote estimator email signature qr code website check lighthouse speed seo free try",
        run: () => {
          close();
          window.location.href = "/tools";
        },
      },
      { id: "work", label: "Selected work", group: "Navigate", keywords: "work showcase portfolio projects shipped", run: go("work") },
      {
        id: "demos",
        label: "Demos",
        hint: "↗",
        group: "Navigate",
        keywords:
          "demo demos examples storefront shop ecommerce booking appointments scheduling directory search filter try clickable sample",
        run: () => {
          close();
          window.location.href = "/demo";
        },
      },
      {
        id: "brightbase",
        label: "BrightBase",
        hint: "↗",
        group: "Navigate",
        keywords: "brightbase crm operations app cleaning scheduling crew invoicing stripe demo software product",
        run: () => {
          close();
          window.location.href = "/brightbase";
        },
      },
      {
        id: "catalog",
        label: "Catalog: everything to use, buy or have built",
        hint: "↗",
        group: "Navigate",
        /* The retired /marketplace command's words are folded in rather
           than dropped: somebody who types "shop", "store", "templates",
           "premade" or "marketplace" was finding the shelf before and
           still should. */
        keywords: "catalog everything products plugins apps integrations ai rental airbnb host childcare portal migration buy linx templates premade store shop embed marketplace",
        run: () => {
          close();
          window.location.href = "/catalog";
        },
      },
      /*
        Three finished pages that had no command at all, which is the gap
        PanelHeader's own note creates: it caps the header at six links and
        says the overflow belongs here, and then the overflow never arrived.

        /turnover was the worst of them — not in the header, not on the
        homepage, not in the footer, not here, and not even in the sitemap.
        A working free tool reachable only by typing its URL.
      */
      {
        id: "turnover",
        label: "Airbnb Cleaning Scheduler",
        hint: "↗",
        group: "Navigate",
        keywords:
          "turnover planner airbnb vrbo rental cleaning schedule calendar ical ics same-day changeover host str short-term free tool",
        run: () => {
          close();
          window.location.href = "/turnover";
        },
      },
      {
        id: "welcome-book",
        label: "Digital Welcome Book",
        hint: "↗",
        group: "Navigate",
        keywords:
          "welcome book guest guide airbnb vrbo rental house manual wifi check-in qr code host str buy 99",
        run: () => {
          close();
          window.location.href = "/welcome-book";
        },
      },
      {
        id: "intake",
        label: "Start the project questionnaire",
        hint: "↗",
        group: "Navigate",
        keywords: "intake questionnaire brief scope start project form answers concept preview",
        run: () => {
          close();
          window.location.href = "/intake";
        },
      },
      {
        id: "approach",
        label: "Approach",
        hint: "↗",
        group: "Navigate",
        keywords: "process method how we work",
        run: () => {
          close();
          window.location.href = "/about#approach";
        },
      },
      /*
        **No Pricing command, Nov 28 2026.** Meg: "leave pricing off for
        now till we figure out the set up of the site". The nav item went
        the same day, and leaving the command would have made ⌘K the one
        place on the site that still hands a visitor the four fixed
        prices, which is the instruction kept everywhere a visitor does
        not look. The route still resolves for a URL she sends by hand.
        Reversible in one block: an entry with id "pricing" whose `run`
        closes and sets `window.location.href = "/pricing"`.
      */
      {
        id: "meg",
        label: "Meet Meg",
        hint: "☕",
        group: "Navigate",
        keywords: "founder meg about story who",
        run: () => {
          close();
          window.location.href = "/about";
        },
      },
      {
        id: "contact",
        label: "Start a conversation",
        hint: "→",
        group: "Actions",
        keywords: "contact talk hire quote",
        run: go("contact"),
      },
      {
        id: "email",
        label: "Email the studio",
        hint: "↗",
        group: "Actions",
        keywords: "mail email contact gmail",
        run: () => {
          close();
          window.location.href = "mailto:contact@mlinx.studio";
        },
      },
      {
        id: "call",
        label: "Call or text",
        hint: "↗",
        group: "Actions",
        keywords: "phone call text sms number",
        run: () => {
          close();
          window.location.href = "tel:+12074329492";
        },
      },
      {
        id: "sitecheck",
        label: "Run a site check",
        hint: "↗",
        group: "Actions",
        keywords: "lighthouse speed audit performance seo accessibility site check pagespeed tool",
        run: () => {
          close();
          window.location.href = "/tools?tool=sitecheck";
        },
      },
      {
        id: "theme",
        label: "Switch between Daylight and Harbor",
        hint: "◑",
        group: "Actions",
        keywords: "theme dark light mode daylight harbor appearance contrast night",
        /* The theme toggle used to be a floating pill on every page. This is
           where it lives now. Left open so it can be flipped back and forth. */
        run: () => toggleTheme(),
      },
      /*
        **Every product and every industry, Nov 30 2026 — appended, not
        substituted.** Each command above still exists and still does what
        it did; these are extra rows in two new groups.

        They are generated from `listedItems` and `industriesPresent()`
        rather than typed, which is the whole reason this is worth doing:
        a hand-written list of thirty-one products in a search box is a
        list that is wrong the week somebody adds the thirty-second, and
        the palette is the one surface where being out of date is
        invisible. `workbench` rows are excluded because `listedItems`
        excludes them, so ⌘K cannot offer a page that 404s.

        The industry rows land on a filtered /catalog URL, which works
        only because the filter state is in the query string.
      */
      ...listedItems.map((i) => ({
        id: `catalog-${i.id}`,
        label: i.name,
        hint: typeLabels[i.type].label,
        group: "Products",
        /* The spec and the best-fit label are what somebody actually
           types — "lockbox", "cleaners", "rental" — so both are searched
           alongside the name. */
        keywords: `${i.oneLineSpec} ${i.bestFitLabel} ${i.industries.join(" ")} ${i.type}`.toLowerCase(),
        run: () => {
          close();
          window.location.href = `/catalog/${i.id}`;
        },
      })),
      ...industriesPresent().map((id) => ({
        id: `industry-${id}`,
        label: `For ${industryLabels[id].toLowerCase()} businesses`,
        hint: "↗",
        group: "Industries",
        keywords: `${industryLabels[id]} industry filter catalog`.toLowerCase(),
        run: () => {
          close();
          window.location.href = `/catalog?industry=${id}`;
        },
      })),
    ];
  }, [close]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) =>
      `${c.label} ${c.group} ${c.keywords ?? ""}`.toLowerCase().includes(q),
    );
  }, [commands, query]);

  // Open/close hotkeys — plus a global `cmdk:open` event so buttons
  // anywhere in the app (Nav, hint chips) can trigger the palette.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "Escape" && open) {
        close();
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("cmdk:open", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("cmdk:open", onOpen);
    };
  }, [open, close]);

  // Focus the input when opened.
  useEffect(() => {
    if (open) {
      setIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  // Clamp selection as results shrink.
  useEffect(() => {
    setIndex((i) => Math.min(i, Math.max(0, results.length - 1)));
  }, [results.length]);

  const onListKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      results[index]?.run();
    }
  };

  // Keep the active row in view.
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-i="${index}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [index]);

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[12vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Command menu"
        >
          <div
            className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
            onClick={close}
            aria-hidden="true"
          />
          <div
            className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-base shadow-2xl"
            onKeyDown={onListKey}
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <span aria-hidden="true" className="text-faint">⌕</span>
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search or jump to…"
                className="w-full bg-transparent py-4 text-sm text-ink placeholder:text-faint focus:outline-none"
              />
              <kbd className="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] text-faint">
                Esc
              </kbd>
            </div>

            <div ref={listRef} className="max-h-[50vh] overflow-y-auto py-2">
              {results.length === 0 && (
                <p className="px-4 py-6 text-center text-sm text-faint">No matches.</p>
              )}
              {results.map((c, i) => {
                const showGroup = i === 0 || results[i - 1].group !== c.group;
                return (
                  <div key={c.id}>
                    {showGroup && (
                      <p className="px-4 pb-1 pt-3 font-mono text-[10px] uppercase tracking-widest text-faint">
                        {c.group}
                      </p>
                    )}
                    <button
                      type="button"
                      data-i={i}
                      onMouseEnter={() => setIndex(i)}
                      onClick={() => c.run()}
                      className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition-colors ${
                        i === index ? "bg-signal/10 text-ink" : "text-muted hover:text-ink"
                      }`}
                    >
                      <span>{c.label}</span>
                      {c.hint && (
                        <span aria-hidden="true" className="text-faint">{c.hint}</span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
