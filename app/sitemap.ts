import type { MetadataRoute } from "next";
import { caseStudies } from "@/lib/content";
import { listedItems, industriesPresent } from "@/lib/catalog";

const SITE_URL = "https://mlinx.studio";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    /* Case studies — the deepest proof pages on the site, so they outrank
       the utility pages. Driven by lib/content.ts, so a new study ships with
       its sitemap entry. `as const` is required: a mapped string widens and
       fails MetadataRoute.Sitemap. */
    ...caseStudies.map((cs) => ({
      url: `${SITE_URL}/work/${cs.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    {
      url: `${SITE_URL}/catalog`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    /*
      One entry per thing in the catalog, driven by `listedItems` so a new
      row ships with its sitemap entry exactly as a case study does — and
      so a `workbench` row never gets one, since `listedItems` excludes
      them and the route 404s on them. These are the pages that answer a
      search for a specific thing ("airbnb welcome book", "cleaning
      booking form"), which /catalog as an index cannot.

      Below the case studies on purpose: a study is the deeper proof.
    */
    ...listedItems.map((i) => ({
      url: `${SITE_URL}/catalog/${i.id}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    /*
      /industries and one page per trade. Driven by `industriesPresent()`,
      so a trade with no tagged row has no URL here and none to crawl,
      matching the route, which 404s on it via `dynamicParams = false`.
      These are the pages that answer a search naming a trade ("cleaning
      business website"), which /catalog as an index cannot.
    */
    {
      url: `${SITE_URL}/builder`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/industries`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    ...industriesPresent().map((i) => ({
      url: `${SITE_URL}/industries/${i}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    /* /contact is the form on a route of its own rather than a hash on the
       homepage, so it is indexable for the first time. */
    {
      url: `${SITE_URL}/contact`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/brightbase`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/services`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/tools`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    /*
      **No /pricing entry, Nov 28 2026.** Meg: "leave pricing off for now
      till we figure out the set up of the site". The nav item came off
      the same day, and a sitemap entry is the louder of the two: it asks
      Google to go and index the four fixed prices and then show them to
      anybody searching for what this costs, which is the page being
      unadvertised arriving by another door. The route still resolves, so
      she can send somebody the URL, and it carries `robots: noindex` so
      dropping it from here is not undone by a crawl that already found
      it. Reversible in one line when prices come back on.
    */
    /* The showcase only. Each demo it links to is `noindex`, because the
       businesses in them are invented and should not rank for anybody
       actually looking to buy a print or book a massage. */
    {
      url: `${SITE_URL}/demo`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/welcome-book`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    /*
      /turnover was missing from this list entirely, which is a plain bug
      rather than a decision. It is a finished, working, free tool — paste an
      Airbnb or Vrbo calendar export, get the cleaning schedule with same-day
      turnarounds flagged — it carries no `noindex`, and it is exactly the
      page a short-term-rental host searching for this would want to land on.
      It was simply never added, so the one page most likely to be found by a
      stranger was the one page search engines were never told about.
    */
    {
      url: `${SITE_URL}/turnover`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/privacy`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/terms`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];
}
