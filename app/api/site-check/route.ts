import { NextResponse } from "next/server";
import { findingsFrom } from "@/lib/siteFindings";

/*
  Site health check — proxies Google PageSpeed Insights (Lighthouse) so the
  homepage band and the Playground tool can return real performance, SEO and
  accessibility scores for any public URL. No data is stored.

  **A key is required, and this comment used to say it was optional.** It read
  "works without a key at low quota", which was true when it was written and
  is not now: Google answers an unkeyed call with
  `quota_limit_value: "0"`, so the keyless path is not a smaller allowance,
  it is none. Measured on 2026-12-04 against the deployed endpoint, which
  returned the rate-limited message in 0.94s — far too fast to have audited
  anything. Every visitor pressing the button got that. `siteCheckConfigured`
  is what the homepage asks so it can leave the band out rather than offer a
  control that cannot work. It lives in `lib/siteFindings.ts` rather than
  here, because a route module may only export the handlers and Next's own
  config keys: exported from this file it fails the build.

  It is read **per request**, not at build: `app/layout.tsx` reads the theme
  header from middleware, so this route renders on demand. Checked both ways
  round rather than reasoned about. In practice that means the key has to be
  on the running deployment, and Vercel applies a changed variable on the
  next deploy, so adding it still needs a redeploy before the band appears.

  The findings come from `lib/siteFindings.ts`, which reads the audits
  Lighthouse actually failed. Nothing here decides what is wrong with
  somebody's site.
*/

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PSI = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";

type Category = "performance" | "accessibility" | "best-practices" | "seo";

function normalizeUrl(raw: string): string | null {
  let candidate = raw.trim();
  if (!candidate) return null;
  if (!/^https?:\/\//i.test(candidate)) candidate = `https://${candidate}`;
  try {
    const u = new URL(candidate);
    if (!u.hostname.includes(".")) return null;
    return u.toString();
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const url = normalizeUrl(searchParams.get("url") ?? "");
  const strategy = searchParams.get("strategy") === "desktop" ? "desktop" : "mobile";

  if (!url) {
    return NextResponse.json(
      { error: "Enter a valid website address, e.g. example.com" },
      { status: 400 },
    );
  }

  const params = new URLSearchParams();
  params.set("url", url);
  params.set("strategy", strategy);
  (["performance", "accessibility", "best-practices", "seo"] as Category[]).forEach((c) =>
    params.append("category", c),
  );
  if (process.env.PAGESPEED_API_KEY) params.set("key", process.env.PAGESPEED_API_KEY);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 55_000);

  try {
    const res = await fetch(`${PSI}?${params.toString()}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    clearTimeout(timeout);

    if (!res.ok) {
      const status = res.status;
      const msg =
        status === 429
          ? "The check is busy right now (rate limited). Give it a minute and try again."
          : status === 400 || status === 404
            ? "Couldn't reach that URL. Check the address and that the site is public."
            : "The check failed. Try again in a moment.";
      return NextResponse.json({ error: msg }, { status: 502 });
    }

    const data = await res.json();
    const lh = data?.lighthouseResult;
    if (!lh) {
      return NextResponse.json(
        { error: "No results came back for that URL." },
        { status: 502 },
      );
    }

    const cat = (id: Category) => {
      const score = lh.categories?.[id]?.score;
      return typeof score === "number" ? Math.round(score * 100) : null;
    };
    const metric = (id: string) => lh.audits?.[id]?.displayValue ?? null;

    return NextResponse.json({
      findings: findingsFrom(lh),
      finalUrl: lh.finalDisplayedUrl ?? lh.requestedUrl ?? url,
      strategy,
      scores: {
        performance: cat("performance"),
        accessibility: cat("accessibility"),
        bestPractices: cat("best-practices"),
        seo: cat("seo"),
      },
      metrics: {
        fcp: metric("first-contentful-paint"),
        lcp: metric("largest-contentful-paint"),
        cls: metric("cumulative-layout-shift"),
        tbt: metric("total-blocking-time"),
        speedIndex: metric("speed-index"),
      },
    });
  } catch (err) {
    clearTimeout(timeout);
    const aborted = err instanceof Error && err.name === "AbortError";
    return NextResponse.json(
      {
        error: aborted
          ? "That check took too long. The site may be slow or blocking the test."
          : "The check failed. Try again in a moment.",
      },
      { status: aborted ? 504 : 502 },
    );
  }
}
