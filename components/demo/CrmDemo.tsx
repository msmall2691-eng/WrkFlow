"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  JOBS,
  REQUESTS,
  THREADS,
  crm,
  jobDateLabel,
  money,
  quoteFor,
  waitedFor,
  type Job,
  type JobKind,
  type Request,
  type RequestStatus,
  type Thread,
} from "@/lib/demo-crm";

/*
  The office screens for /demo/crm.

  **Two screens, not four.** The product this is drawn from has a flow
  board, a requests queue, a month calendar and a quote funnel. A month
  grid of chips and a funnel of percentages are both pictures of data
  rather than things a visitor can do, and four tabs is a visitor reading
  a menu instead of understanding a workflow. So: the board, and the queue
  that feeds it. The two that move.

  **Every number at the top is computed from the same state the columns
  render.** That is the whole demo. A counter row typed as six literals
  looks identical in a screenshot and says nothing, and the moment a
  visitor answers a message and the "replies owed" figure does not move,
  the page has told them it is a mock-up. Answer one and it drops; quote a
  request and it leaves the new pile and lands under "to book".

  **It wears the studio's chrome, where the other three demos refuse it.**
  Those are a client's storefront, a client's booking page and a client's
  directory, and a visitor looking at them is picturing their own site. An
  office CRM is the opposite case: nobody is imagining their customers
  seeing it, so dressing it as a fourth fictional brand would buy nothing
  and cost the site a consistent header. The invented company is in the
  content, where it belongs, and the banner says so before anything else.

  Motion is transform and opacity on the design's own curve, 150ms, with a
  reduced-motion branch that lands on the end state.
*/

type Mode = "flow" | "requests";

/** A thread the visitor has answered. Nothing is sent; this is the state. */
type Answered = Record<string, true>;

const KIND_DOT: Record<JobKind, string> = {
  residential: "var(--cp-violet-ink)",
  commercial: "var(--cp-soft)",
  turnover: "var(--cp-ink)",
};

export default function CrmDemo() {
  const [mode, setMode] = useState<Mode>("flow");
  const [answered, setAnswered] = useState<Answered>({});
  const [requests, setRequests] = useState<Request[]>(REQUESTS);
  const [open, setOpen] = useState<string | null>(null);

  const threads = useMemo(() => THREADS.filter((t) => !answered[t.id]), [answered]);
  const jobs = JOBS;

  /*
    The counter row. Derived here and nowhere else, so a column and the
    number above it cannot disagree — which is the one failure that would
    make the whole screen untrustworthy rather than merely wrong.
  */
  const counts = useMemo(
    () => [
      { id: "replies", n: threads.length, label: "replies owed" },
      { id: "tobook", n: requests.filter((r) => r.status === "quoted").length, label: "to book" },
      { id: "crew", n: jobs.filter((j) => j.crewNeeded).length, label: "crew needed" },
      { id: "closeout", n: jobs.filter((j) => j.openToCloseOut).length, label: "not closed out" },
      {
        id: "unpaid",
        n: jobs.filter((j) => !j.invoicePaid).length,
        label: "unpaid invoices",
      },
    ],
    [threads.length, requests, jobs],
  );

  const quote = (id: string) => {
    setRequests((rs) => rs.map((r) => (r.id === id ? { ...r, status: "quoted" as RequestStatus } : r)));
    setOpen(null);
  };
  const archive = (id: string) => {
    setRequests((rs) => rs.filter((r) => r.id !== id));
    setOpen(null);
  };

  return (
    <main className="relative z-10">
      {/* First in the DOM. These read like a real company's client list. */}
      <p
        data-testid="crm-note"
        className="border-b border-[var(--cp-line)] bg-[var(--cp-fill)] px-5 py-2.5 text-center text-[13px] leading-snug text-[color:var(--cp-soft)]"
      >
        {crm.demoNote}
      </p>

      <section className="border-b border-[var(--cp-line)] py-10 md:py-14">
        <div className="mx-auto max-w-6xl px-5 md:px-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[color:var(--cp-faint)]">
            Office
          </p>
          <h1 className="display-serif mt-1 text-[2rem] leading-[1.05] text-[color:var(--cp-ink)] md:text-[2.75rem]">
            {crm.name}
          </h1>
          <p className="mt-3 max-w-[56ch] text-[1.0625rem] leading-relaxed text-[color:var(--cp-muted)]">
            {crm.tagline} Answer a message or price a request, and every count above the columns
            moves with it.
          </p>

          <div className="mt-6 flex gap-2" role="group" aria-label="Screen">
            <Tab on={mode === "flow"} onClick={() => setMode("flow")} testid="crm-tab-flow">
              Flow
            </Tab>
            <Tab
              on={mode === "requests"}
              onClick={() => setMode("requests")}
              testid="crm-tab-requests"
            >
              Requests
              <span className="ml-1.5 font-mono text-[11px] tabular-nums opacity-70">
                {requests.length}
              </span>
            </Tab>
          </div>
        </div>
      </section>

      <section className="py-8 md:py-10">
        <div className="mx-auto max-w-6xl px-5 md:px-6">
          {/* The counters, on both screens, because they are the state of the
              whole pipeline rather than of one tab. */}
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {counts.map((c) => (
              <li
                key={c.id}
                data-testid={`crm-count-${c.id}`}
                data-n={c.n}
                className="rounded-xl border border-[var(--cp-line)] bg-[var(--cp-fill)] p-3.5"
              >
                <p className="font-mono text-[1.5rem] leading-none tabular-nums text-[color:var(--cp-ink)]">
                  {c.n}
                </p>
                <p className="mt-1.5 text-[12.5px] leading-snug text-[color:var(--cp-muted)]">
                  {c.label}
                </p>
              </li>
            ))}
          </ul>

          {mode === "flow" ? (
            <div className="mt-7 grid gap-7 lg:grid-cols-2">
              <Column
                title="Waiting on you"
                note="Messages nobody has answered yet, oldest first."
                count={threads.length}
              >
                {threads.length === 0 ? (
                  <p
                    data-testid="crm-inbox-clear"
                    className="rounded-xl border border-dashed border-[var(--cp-line)] p-5 text-[14px] text-[color:var(--cp-muted)]"
                  >
                    Nobody is waiting on an answer. In the real thing this is the only column an
                    owner wants empty by the end of the day.
                  </p>
                ) : (
                  <ul className="space-y-2.5" data-testid="crm-threads">
                    {[...threads]
                      .sort((a, b) => b.waitingHours - a.waitingHours)
                      .map((t) => (
                        <ThreadCard
                          key={t.id}
                          t={t}
                          onAnswer={() => setAnswered((a) => ({ ...a, [t.id]: true }))}
                        />
                      ))}
                  </ul>
                )}
              </Column>

              <Column
                title="Booked"
                note="Every job on the books, with what each one still needs."
                count={jobs.length}
              >
                <ul className="space-y-2.5">
                  {[...jobs]
                    .sort((a, b) => a.dayOffset - b.dayOffset)
                    .map((j) => (
                      <JobCard key={j.id} j={j} />
                    ))}
                </ul>
              </Column>
            </div>
          ) : (
            <div className="mt-7">
              <Column
                title="Requests"
                note="What came in, from wherever it came in, with the facts a price is worked out from."
                count={requests.length}
              >
                {requests.length === 0 ? (
                  <p
                    data-testid="crm-requests-clear"
                    className="rounded-xl border border-dashed border-[var(--cp-line)] p-5 text-[14px] text-[color:var(--cp-muted)]"
                  >
                    Nothing left in the queue. Every request was quoted or archived.
                  </p>
                ) : (
                  <ul className="grid gap-3 md:grid-cols-2" data-testid="crm-requests">
                    {requests.map((r) => (
                      <RequestCard
                        key={r.id}
                        r={r}
                        open={open === r.id}
                        onToggle={() => setOpen(open === r.id ? null : r.id)}
                        onQuote={() => quote(r.id)}
                        onArchive={() => archive(r.id)}
                      />
                    ))}
                  </ul>
                )}
              </Column>
            </div>
          )}

          <p className="mt-10 max-w-[62ch] text-[0.9375rem] leading-relaxed text-[color:var(--cp-muted)]">
            This is the office half of a service business: the enquiry, the price, the booked job
            and the invoice, in one place instead of four.{" "}
            <Link
              href="/?offer=call#contact"
              className="underline decoration-[color:var(--cp-ink)]/30 underline-offset-4 hover:decoration-[color:var(--cp-ink)]"
            >
              Say what yours would need
            </Link>
            .
          </p>
          <p className="mt-3 max-w-[62ch] text-[0.875rem] leading-relaxed text-[color:var(--cp-faint)]">
            {crm.demoNote}
          </p>
        </div>
      </section>
    </main>
  );
}

function Tab({
  on,
  onClick,
  children,
  testid,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
  testid: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      data-testid={testid}
      className={`rounded-full border px-4 py-2 text-[14px] transition-colors motion-reduce:transition-none ${
        on
          ? "border-[color:var(--cp-ink)] bg-[var(--cp-fill-strong,var(--cp-fill))] text-[color:var(--cp-ink)]"
          : "border-[var(--cp-line)] text-[color:var(--cp-muted)] hover:border-[color:var(--cp-hairline-strong)]"
      }`}
    >
      {children}
    </button>
  );
}

function Column({
  title,
  note,
  count,
  children,
}: {
  title: string;
  note: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 border-b border-[var(--cp-line)] pb-2.5">
        <h2 className="text-[1.0625rem] text-[color:var(--cp-ink)]">{title}</h2>
        <span className="font-mono text-[12px] tabular-nums text-[color:var(--cp-faint)]">
          {count}
        </span>
      </div>
      <p className="mt-2 text-[13px] leading-snug text-[color:var(--cp-faint)]">{note}</p>
      <div className="mt-3.5">{children}</div>
    </div>
  );
}

/** The channel it arrived on, which is the one thing every office list shows. */
function ChannelBadge({ channel }: { channel: Thread["channel"] }) {
  return (
    <span className="rounded border border-[var(--cp-line)] px-1.5 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[color:var(--cp-faint)]">
      {channel}
    </span>
  );
}

function ThreadCard({ t, onAnswer }: { t: Thread; onAnswer: () => void }) {
  const [composing, setComposing] = useState(false);
  const [text, setText] = useState("");

  return (
    <li className="rounded-xl border border-[var(--cp-line)] bg-[var(--cp-fill)] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[15px] text-[color:var(--cp-ink)]">{t.who}</span>
        <ChannelBadge channel={t.channel} />
        <span className="font-mono text-[11px] tabular-nums text-[color:var(--cp-faint)]">
          waiting {waitedFor(t.waitingHours)}
        </span>
      </div>
      <p className="mt-1.5 text-[13px] text-[color:var(--cp-soft)]">{t.about}</p>
      <p className="mt-2 text-[14px] leading-relaxed text-[color:var(--cp-muted)]">
        &ldquo;{t.said}&rdquo;
      </p>

      {composing ? (
        <div className="mt-3">
          <label className="block">
            <span className="sr-only">Your reply to {t.who}</span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={3}
              placeholder="Type the answer…"
              data-testid={`crm-reply-box-${t.id}`}
              className="w-full rounded-lg border border-[var(--cp-line)] bg-transparent px-3 py-2 text-[14px] text-[color:var(--cp-ink)] outline-none placeholder:text-[color:var(--cp-faint)] focus:border-[color:var(--cp-violet-ink)]"
            />
          </label>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onAnswer}
              data-testid={`crm-mark-answered-${t.id}`}
              className="rounded-full bg-[var(--cp-ink)] px-3.5 py-1.5 text-[13px] text-[color:var(--cp-on-ink)] transition-transform duration-150 hover:-translate-y-px motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              Mark answered
            </button>
            <button
              type="button"
              onClick={() => setComposing(false)}
              className="text-[13px] text-[color:var(--cp-faint)] hover:text-[color:var(--cp-ink)]"
            >
              Cancel
            </button>
            <span className="text-[12px] text-[color:var(--cp-faint)]">Nothing is sent.</span>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setComposing(true)}
          data-testid={`crm-reply-${t.id}`}
          className="mt-3 rounded-full border border-[var(--cp-line)] px-3.5 py-1.5 text-[13px] text-[color:var(--cp-ink)] transition-colors hover:border-[color:var(--cp-hairline-strong)] motion-reduce:transition-none"
        >
          Reply
        </button>
      )}
    </li>
  );
}

function JobCard({ j }: { j: Job }) {
  const past = j.dayOffset < 0;
  const [open, setOpen] = useState(false);
  /*
    "Needs cleaner" is derived from `crewNeeded` rather than typed into the
    job's tags, for the same reason the counters are derived: a chip and
    the count above it that are written separately are a chip and a count
    that will disagree.
  */
  const tags = [
    ...(j.crewNeeded ? ["needs cleaner"] : []),
    ...j.tags,
    ...(j.openToCloseOut ? ["not closed out"] : []),
  ];
  return (
    <li
      data-testid={`crm-job-${j.id}`}
      className="rounded-xl border border-[var(--cp-line)] bg-[var(--cp-fill)] p-4 transition-transform duration-150 hover:-translate-y-px motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-[15px] text-[color:var(--cp-ink)]">{j.client}</span>
        <span className="font-mono text-[12px] tabular-nums text-[color:var(--cp-soft)]">
          {jobDateLabel(j.dayOffset)} · {j.window}
        </span>
      </div>
      <p className="mt-1 text-[13px] text-[color:var(--cp-faint)]">{j.property}</p>

      <ul className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <li className="inline-flex items-center gap-1.5 text-[12px] text-[color:var(--cp-soft)]">
          {/* A dot and a word, because a filled pill around a status word is
              the thing the design language bans. */}
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: KIND_DOT[j.kind] }}
          />
          {j.kind}
        </li>
        {tags.map((tag) => (
          <li
            key={tag}
            className="rounded border border-[var(--cp-line)] px-1.5 py-0.5 text-[11.5px] text-[color:var(--cp-faint)]"
          >
            {tag}
          </li>
        ))}
      </ul>

      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--cp-line)] pt-2.5 text-[12.5px] text-[color:var(--cp-muted)]">
        <span className="font-mono tabular-nums">{money(j.invoiceCents)}</span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: j.invoicePaid ? "var(--cp-soft)" : "var(--cp-violet-ink)" }}
          />
          {j.invoicePaid ? "paid" : past ? "unpaid, work done" : "unpaid"}
        </span>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          data-testid={`crm-open-job-${j.id}`}
          className="text-[color:var(--cp-ink)] underline decoration-[color:var(--cp-ink)]/30 underline-offset-4 hover:decoration-[color:var(--cp-ink)]"
        >
          {open ? "Close job" : "Open job"}
        </button>
      </p>

      {open && (
        <dl
          data-testid={`crm-job-detail-${j.id}`}
          className="mt-2.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t border-[var(--cp-line)] pt-2.5 text-[12.5px]"
        >
          <dt className="text-[color:var(--cp-faint)]">Crew</dt>
          <dd className="text-[color:var(--cp-soft)]">
            {j.crewNeeded ? "Nobody assigned yet" : "Assigned"}
          </dd>
          <dt className="text-[color:var(--cp-faint)]">Scope</dt>
          <dd className="text-[color:var(--cp-soft)]">
            {j.kind} clean, {j.window}
          </dd>
          <dt className="text-[color:var(--cp-faint)]">Closed out</dt>
          <dd className="text-[color:var(--cp-soft)]">
            {j.openToCloseOut ? "Not yet, work is done" : past ? "Yes" : "Not due"}
          </dd>
          <dt className="text-[color:var(--cp-faint)]">Invoice</dt>
          <dd className="text-[color:var(--cp-soft)]">
            {money(j.invoiceCents)}, {j.invoicePaid ? "paid" : "unpaid"}
          </dd>
        </dl>
      )}
    </li>
  );
}

function RequestCard({
  r,
  open,
  onToggle,
  onQuote,
  onArchive,
}: {
  r: Request;
  open: boolean;
  onToggle: () => void;
  onQuote: () => void;
  onArchive: () => void;
}) {
  const q = quoteFor(r.kind, r.facts);
  const quoted = r.status === "quoted";

  return (
    <li
      data-testid={`crm-request-${r.id}`}
      data-status={r.status}
      className="flex flex-col rounded-xl border border-[var(--cp-line)] bg-[var(--cp-fill)] p-4"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[15px] text-[color:var(--cp-ink)]">{r.who}</span>
        <ChannelBadge channel={r.channel} />
      </div>

      <p className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] text-[color:var(--cp-soft)]">
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full"
          style={{ background: quoted ? "var(--cp-soft)" : "var(--cp-violet-ink)" }}
        />
        {r.status}
      </p>

      {/* The facts a cleaner prices from, shown rather than only priced off. */}
      <p className="mt-2.5 font-mono text-[12px] tabular-nums text-[color:var(--cp-faint)]">
        {r.kind !== "commercial" && <>{r.facts.beds} bd · </>}
        {r.facts.baths} ba
        {r.facts.guests ? ` · sleeps ${r.facts.guests}` : ""}
      </p>
      <p className="mt-2 text-[13.5px] leading-snug text-[color:var(--cp-soft)]">{r.scope}</p>
      <p className="mt-2 text-[13.5px] leading-relaxed text-[color:var(--cp-muted)]">
        &ldquo;{r.said}&rdquo;
      </p>
      {r.flag && (
        <p className="mt-2 border-l-2 border-[color:var(--cp-violet-line)] pl-2.5 text-[12.5px] leading-snug text-[color:var(--cp-soft)]">
          {r.flag}
        </p>
      )}

      <div className="mt-auto pt-3.5">
        {quoted ? (
          <p className="text-[13px] text-[color:var(--cp-soft)]">
            Quoted at{" "}
            <span className="font-mono tabular-nums text-[color:var(--cp-ink)]">
              {money(q.cents)}
            </span>
            , waiting to be booked.
          </p>
        ) : open ? (
          <div data-testid={`crm-quote-panel-${r.id}`}>
            {/* Worked out from the facts on the card, line by line, rather
                than a number somebody typed into the data file. */}
            <ul className="space-y-1">
              {q.lines.map((l) => (
                <li
                  key={l.label}
                  className="flex justify-between gap-3 font-mono text-[12px] tabular-nums text-[color:var(--cp-muted)]"
                >
                  <span>{l.label}</span>
                  <span>{money(l.cents)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 flex justify-between gap-3 border-t border-[var(--cp-line)] pt-2 font-mono text-[13px] tabular-nums text-[color:var(--cp-ink)]">
              <span>quote</span>
              <span data-testid={`crm-quote-total-${r.id}`}>{money(q.cents)}</span>
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onQuote}
                data-testid={`crm-send-quote-${r.id}`}
                className="rounded-full bg-[var(--cp-ink)] px-3.5 py-1.5 text-[13px] text-[color:var(--cp-on-ink)] transition-transform duration-150 hover:-translate-y-px motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                Send the quote
              </button>
              <button
                type="button"
                onClick={onToggle}
                className="text-[13px] text-[color:var(--cp-faint)] hover:text-[color:var(--cp-ink)]"
              >
                Cancel
              </button>
              <span className="text-[12px] text-[color:var(--cp-faint)]">Nothing is sent.</span>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggle}
              data-testid={`crm-quote-${r.id}`}
              className="rounded-full border border-[color:var(--cp-hairline-strong)] px-3.5 py-1.5 text-[13px] text-[color:var(--cp-ink)] transition-colors hover:border-[color:var(--cp-ink)] motion-reduce:transition-none"
            >
              Quote
            </button>
            <button
              type="button"
              onClick={onArchive}
              data-testid={`crm-archive-${r.id}`}
              className="rounded-full border border-[var(--cp-line)] px-3.5 py-1.5 text-[13px] text-[color:var(--cp-muted)] transition-colors hover:text-[color:var(--cp-ink)] motion-reduce:transition-none"
            >
              Archive
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
