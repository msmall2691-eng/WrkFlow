import { caseStudies, services, work, type WorkItem } from "@/lib/content";

/*
  The browser frame a real capture sits in, and the three questions it has
  to answer about a piece of work.

  **Moved here rather than copied**, which is the whole point. These four
  functions were local to `StageWork` and the ask band needs every one of
  them: the chrome label, whether that label is a real host, which service
  a project is proof of, and the frame itself. A second copy is how one
  band starts showing a domain for a private system, or calls BrightBase
  proof of a category `work[]` no longer files it under. `StageWork`
  imports them from here now and nothing was changed on the way across.
*/

/** What the browser chrome reads: the real host, or what the thing is. */
export function chromeLabel(item: WorkItem) {
  if (item.displayDomain) return item.displayDomain;
  if (item.url) {
    try {
      return new URL(item.url).host.replace(/^www\./, "");
    } catch {
      /* A malformed URL in the data should not take the page down. */
    }
  }
  /* A private system has no host to show, so it says what it is instead.
     `status` is the field that already means that ("In use every day",
     "In use, nothing sends unapproved"). */
  return item.status ?? item.tag;
}

/** True when `chromeLabel` fell back to prose, so the chrome should not set
    it in the address-bar monospace. */
export function hasRealHost(item: WorkItem) {
  if (!item.displayDomain && !item.url) return false;
  if (item.displayDomain) return true;
  try {
    new URL(item.url as string);
    return true;
  } catch {
    return false;
  }
}

/** The service this is proof of, which is what `category` is for. */
export function proofOf(item: WorkItem) {
  const service = services.find((s) => s.id === item.category);
  const label = service?.short ?? item.tag;
  return item.client ? `${label} · client work` : label;
}

/**
 * Where a card for this project should send somebody, or nothing.
 *
 * The order is the one `WorkItem` already documents: a case study owns the
 * outward link when there is one, then an internal page, then the live
 * site. A private system with none of the three is deliberately not a
 * link — there is nowhere honest to send anybody.
 */
export function destinationOf(item: WorkItem): string | undefined {
  if (item.caseStudy) return `/work/${item.caseStudy}`;
  if (item.page) return item.page;
  return item.url;
}

/** The capture a project shows: its case study's hero, else its own shot. */
export function shotOf(item: WorkItem) {
  const study = item.caseStudy
    ? caseStudies.find((c) => c.slug === item.caseStudy)
    : undefined;
  return { shot: study?.hero.src ?? item.shot, alt: study?.hero.alt };
}

export function Frame({
  item,
  eager = false,
  sizes,
}: {
  item: WorkItem;
  eager?: boolean;
  /* Only set where the frame is not the full column width, so the browser
     is not asked to guess. The captures are 1600-2880px wide, which is
     what makes them readable; handing a phone the whole file is what makes
     that expensive. */
  sizes?: string;
}) {
  const { shot, alt } = shotOf(item);
  if (!shot) return null;

  return (
    <figure className="frame">
      <div className="chrome" aria-hidden="true">
        <span className="dot" />
        <span className="dot" />
        <span className="dot" />
        <span className={hasRealHost(item) ? "host" : "host host-note"}>
          {chromeLabel(item)}
        </span>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={shot}
        /* The case study's own description where there is one; otherwise
           the shape `TakeReel` already uses for a capture of real work. */
        alt={alt ?? `${item.title}, as it runs today`}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        sizes={sizes}
      />
    </figure>
  );
}

/** Every piece of work that is proof of one service, in `work[]` order. */
export function proofFor(category: WorkItem["category"]) {
  return work.filter((w) => w.category === category);
}
