"use client";

import { useState } from "react";
import Link from "next/link";
import { categoryLabels, type Finding } from "@/lib/siteFindings";
import { siteCheck } from "@/lib/content";

/*
  The homepage site check: a visitor types their own address and gets a
  real Google Lighthouse audit of it, then the handful of things it
  measured as worth fixing, then one door into the work that fixes them.

  **It is the only thing on this page that is about the visitor's
  business rather than Meg's.** That is the whole argument for it being
  this high: everything else on the homepage asks somebody to look at
  work that has already been done, and this hands them something before
  they have spoken to anybody.

  **Nothing here is invented.** The scores are Lighthouse's. The findings
  are audits Lighthouse failed on their site, with its own wording and
  its own savings estimates; see the long note in `lib/siteFindings.ts`.
  No model is asked what is wrong with anybody's website, because a model
  asked that produces findings that read exactly like measured ones.

  **It is not rendered at all when no key is configured.** The page asks
  `siteCheckConfigured()` on the server. Before this shipped the tool was
  live at /tools and answered every visitor with "the check is busy right
  now", because Google's keyless quota is zero rather than small; an
  input that cannot work is worse on a homepage than no input, and
  worse still as the first thing anybody touches.

  **The result replaces the form rather than appearing under it**, since
  an audit takes ten to thirty seconds and a visitor who has scrolled on
  should not come back to a changed page height. The band reserves its
  own height while running.
*/

type Result = {
  finalUrl: string;
  scores: {
    performance: number | null;
    accessibility: number | null;
    bestPractices: number | null;
    seo: number | null;
  };
  findings: Finding[];
};

const ringColor = (s: number | null) =>
  s == null ? "var(--fg-3)" : s >= 90 ? "#2fbf9e" : s >= 50 ? "#d9a441" : "#e5645a";

export default function SiteCheckBand() {
  const [url, setUrl] = useState("");
  const [state, setState] = useState<"idle" | "running" | "done" | "failed">("idle");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim() || state === "running") return;
    setState("running");
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`/api/site-check?url=${encodeURIComponent(url.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? siteCheck.genericError);
        setState("failed");
        return;
      }
      setResult(data as Result);
      setState("done");
    } catch {
      setError(siteCheck.genericError);
      setState("failed");
    }
  }

  const scores: [string, number | null][] = result
    ? [
        ["Speed", result.scores.performance],
        ["Accessibility", result.scores.accessibility],
        ["Basics", result.scores.bestPractices],
        ["SEO", result.scores.seo],
      ]
    : [];

  return (
    <div className="sc">
      {state !== "done" && (
        <form className="sc-form" onSubmit={run}>
          <label className="sc-label" htmlFor="sc-url">
            {siteCheck.inputLabel}
          </label>
          <div className="sc-row">
            <input
              id="sc-url"
              className="sc-input"
              type="text"
              inputMode="url"
              autoComplete="url"
              placeholder={siteCheck.placeholder}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={state === "running"}
            />
            <button className="btn btn-solid" type="submit" disabled={state === "running"}>
              {state === "running" ? siteCheck.running : siteCheck.submit}
            </button>
          </div>
          {/* Said before they press, not after: a ten to thirty second
              wait with no warning reads as a page that has broken. */}
          <p className="sc-note" aria-live="polite">
            {state === "running" ? siteCheck.runningNote : siteCheck.note}
          </p>
          {error && (
            <p className="sc-error" role="alert">
              {error}
            </p>
          )}
        </form>
      )}

      {state === "done" && result && (
        <div className="sc-result">
          <p className="sc-resulturl">{result.finalUrl}</p>

          <ul className="sc-scores">
            {scores.map(([label, value]) => (
              <li key={label} className="sc-score">
                <span className="sc-num" style={{ color: ringColor(value) }}>
                  {value ?? "—"}
                </span>
                <span className="sc-scorelabel">{label}</span>
              </li>
            ))}
          </ul>

          {result.findings.length > 0 ? (
            <>
              <h3 className="sc-h3">{siteCheck.findingsHeading}</h3>
              <ul className="sc-findings">
                {result.findings.map((f) => (
                  <li key={f.id} className="sc-finding">
                    <span className="sc-tag">{categoryLabels[f.category]}</span>
                    <span className="sc-findingbody">
                      <span className="sc-findingtitle">{f.means ?? f.title}</span>
                      {/* Lighthouse's own estimate, labelled as an
                          estimate because that is what it is. */}
                      {f.savingsMs !== null && (
                        <span className="sc-saving">
                          Lighthouse estimates about {(f.savingsMs / 1000).toFixed(1)}s
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="sc-clean">{siteCheck.nothingFound}</p>
          )}

          <p className="sc-after">
            <Link href={siteCheck.door.href} className="btn btn-solid">
              {siteCheck.door.label}
            </Link>
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => {
                setState("idle");
                setResult(null);
              }}
            >
              {siteCheck.again}
            </button>
          </p>
          <p className="sc-note">{siteCheck.source}</p>
        </div>
      )}
    </div>
  );
}
