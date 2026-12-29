"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import festivalJson from "@/data/festival.json";
import seedCommitments from "@/data/promises.json";
import seedSources from "@/data/sources.json";
import { findClashes, promisedTotal } from "@/lib/clashes";
import { EMPTY, loadAdded, saveAdded, type Added } from "@/lib/store";
import type { Clash, Commitment, Festival, Source } from "@/lib/types";

const festival = festivalJson as Festival;

const EXAMPLE = `From: Mei Tanaka
To: DJ Ostara
Subject: Re: getting my decks to Stage B

Hi Ost,

Sorted. You've got a buggy on Saturday to get your decks from the gate to Stage B.

Mei`;

const dayLabel = (date: string | null) => festival.days.find((d) => d.date === date)?.label ?? date ?? "";
const button =
  "border border-edge bg-surface px-4 py-2 font-medium whitespace-nowrap transition hover:bg-hover active:translate-y-px disabled:opacity-60";
const primary =
  "border border-foreground bg-foreground px-4 py-2 font-medium whitespace-nowrap text-background transition hover:bg-muted active:translate-y-px disabled:opacity-60";
const link = "py-1 whitespace-nowrap underline underline-offset-4 hover:decoration-2";

export default function Ledger() {
  const [added, setAdded] = useState<Added>(EMPTY);
  const [openClash, setOpenClash] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Commitment | null>(null);
  const [adding, setAdding] = useState(false);
  const [staff, setStaff] = useState<string | null>(null);

  useEffect(() => setAdded(loadAdded()), []);

  const sources = useMemo(() => [...(seedSources as Source[]), ...added.sources], [added]);
  const commitments = useMemo(() => [...(seedCommitments as Commitment[]), ...added.commitments], [added]);
  const clashes = useMemo(() => findClashes(commitments, festival.resources), [commitments]);
  const firm = commitments.filter((c) => c.status === "firm");
  const byId = (id: string) => commitments.find((c) => c.id === id)!;

  const update = (next: Added) => {
    setAdded(next);
    saveAdded(next);
  };

  const shown = staff ? commitments.filter((c) => c.madeBy === staff) : commitments;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold">The Promise Ledger</h1>
          <p className="mt-1 text-muted">
            {festival.name}, {festival.days[1].label} to {festival.days[3].label}. Everything Fieldday has said yes to.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {added.sources.length > 0 && (
            <button className={button} onClick={() => update(EMPTY)}>
              Remove pasted ({added.sources.length})
            </button>
          )}
          <button className={primary} onClick={() => setAdding(true)}>
            Add a conversation
          </button>
        </div>
      </header>

      <p className="mt-10 max-w-3xl text-3xl leading-tight font-bold text-balance sm:text-4xl">
        {commitments.length} promises made.{" "}
        <span className={`inline-block ${clashes.length ? "text-accent" : ""}`}>
          {clashes.length === 0 ? "No clashes." : `${clashes.length} ${clashes.length === 1 ? "clash" : "clashes"} to sort out.`}
        </span>
      </p>
      <p className="mt-3 text-muted">Found in {sources.length} emails, call notes and contracts.</p>

      <section className="mt-10" aria-labelledby="clashes">
        <h2 id="clashes" className="text-xl font-bold">
          Clashes
        </h2>
        {clashes.length === 0 ? (
          <p className="mt-3 text-muted">
            Nothing clashes. Add a conversation to check it against the ledger.
          </p>
        ) : (
          <ul className="mt-3 border-t-2 border-foreground">
            {clashes.map((clash) => (
              <ClashRow
                key={clash.id}
                clash={clash}
                commitments={clash.commitmentIds.map(byId)}
                open={openClash === clash.id}
                onToggle={() => setOpenClash(openClash === clash.id ? null : clash.id)}
                onView={setViewing}
              />
            ))}
          </ul>
        )}
      </section>

      <section className="mt-14" aria-labelledby="capacity">
        <h2 id="capacity" className="text-xl font-bold">
          Promised against what exists
        </h2>
        <table className="mt-3 w-full border-t-2 border-foreground text-left">
          <thead>
            <tr className="border-b border-line text-muted">
              <th className="py-2 pr-3 font-medium">Item</th>
              <th className="px-2 py-2 text-right font-medium sm:w-32">Promised</th>
              <th className="px-2 py-2 text-right font-medium sm:w-32">Exist</th>
              <th className="py-2 pl-2 text-right font-medium sm:w-32">Left</th>
            </tr>
          </thead>
          <tbody>
            {festival.resources
              .filter((r) => r.kind === "countable")
              .map((r) => {
                const days = r.per === "day" ? festival.days.map((d) => d.date) : [null];
                const peak = days
                  .map((day) => ({ day, total: promisedTotal(firm, r, day) }))
                  .sort((a, b) => b.total - a.total)[0];
                const left = r.capacity! - peak.total;
                return (
                  <tr key={r.id} className="border-b border-line align-baseline">
                    <th scope="row" className="py-2.5 pr-3 font-medium">
                      {r.name}
                      {peak.day && <span className="block font-normal text-muted">Busiest day, {dayLabel(peak.day)}</span>}
                    </th>
                    <td className="px-2 py-2.5 text-right">{peak.total}</td>
                    <td className="px-2 py-2.5 text-right">{r.capacity}</td>
                    <td className={`py-2.5 pl-2 text-right font-bold ${left < 0 ? "text-accent" : ""}`}>
                      {left < 0 ? `${-left} short` : left}
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </section>

      <section className="mt-14" aria-labelledby="all">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="all" className="text-xl font-bold">
            Every promise
          </h2>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by who promised">
            {[null, ...festival.staff.map((s) => s.name)].map((name) => (
              <button
                key={name ?? "all"}
                aria-pressed={staff === name}
                onClick={() => setStaff(name)}
                className={`px-3 py-1.5 ${
                  staff === name ? "bg-foreground text-background" : "hover:bg-hover"
                }`}
              >
                {name ? name.split(" ")[0] : "Everyone"}
              </button>
            ))}
          </div>
        </div>
        {/* a table on wide screens; on a phone each row stacks */}
        <table className="mt-3 block w-full border-t-2 border-foreground text-left sm:table">
            <thead className="hidden border-b border-line text-muted sm:table-header-group">
              <tr>
                <th className="py-2 pr-3 font-medium">Promised to</th>
                <th className="px-3 py-2 font-medium">What</th>
                <th className="px-3 py-2 font-medium">By</th>
                <th className="py-2 pl-3 font-medium">
                  <span className="sr-only">Source</span>
                </th>
              </tr>
            </thead>
            <tbody className="block sm:table-row-group">
              {shown.map((c) => (
                <tr key={c.id} className="block border-b border-line py-2 align-baseline sm:table-row">
                  <td className="block font-medium sm:table-cell sm:py-2 sm:pr-3 sm:whitespace-nowrap">{c.madeTo}</td>
                  <td className="block sm:table-cell sm:px-3 sm:py-2">
                    {c.summary}
                    {c.status === "tentative" && <span className="ml-2 text-muted">(not counted)</span>}
                  </td>
                  <td className="inline-block text-muted sm:table-cell sm:px-3 sm:py-2 sm:whitespace-nowrap">{c.madeBy}</td>
                  <td className="inline-block pl-4 sm:table-cell sm:py-2 sm:pl-3 sm:text-right">
                    <button className={link} onClick={() => setViewing(c)}>
                      See where
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
        </table>
      </section>

      {viewing && (
        <SourceSheet
          commitment={viewing}
          source={sources.find((s) => s.id === viewing.sourceId)!}
          onClose={() => setViewing(null)}
        />
      )}
      {adding && (
        <AddSheet
          onClose={() => setAdding(false)}
          onAdded={(source, found) =>
            update({ sources: [...added.sources, source], commitments: [...added.commitments, ...found] })
          }
        />
      )}
    </main>
  );
}

function ClashRow({
  clash,
  commitments,
  open,
  onToggle,
  onView,
}: {
  clash: Clash;
  commitments: Commitment[];
  open: boolean;
  onToggle: () => void;
  onView: (c: Commitment) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const people = new Set(commitments.map((c) => c.madeBy));

  const writeDraft = async () => {
    setState("loading");
    try {
      const res = await fetch("/api/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ headline: clash.headline, commitments }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setDraft(data.draft);
      setState("idle");
    } catch {
      setState("error");
    }
  };

  return (
    <li className="border-b border-line">
      <button
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3 text-left hover:bg-hover"
      >
        <span className="text-lg font-semibold text-accent">{clash.headline}</span>
        <span className="text-muted">
          {commitments.length} {commitments.length === 1 ? "promise" : "promises"}, {people.size}{" "}
          {people.size === 1 ? "person" : "people"}
          <span className="ml-4 inline-block w-10 text-foreground underline underline-offset-4">{open ? "Hide" : "Show"}</span>
        </span>
      </button>
      {open && (
        <div className="bg-surface p-4 sm:p-5">
          <ul className="grid gap-4">
            {commitments.map((c) => (
              <li key={c.id}>
                <p>
                  <span className="font-medium">{c.madeBy}</span> to{" "}
                  <span className="font-medium">{c.madeTo}</span>: {c.summary}
                </p>
                <p className="mt-0.5 text-muted">
                  &ldquo;{c.quote}&rdquo;{" "}
                  <button className={link} onClick={() => onView(c)}>
                    See where
                  </button>
                </p>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button className={button} onClick={writeDraft} disabled={state === "loading"}>
              {state === "loading" ? "Drafting" : draft ? "Draft again" : "Draft a fix"}
            </button>
            {state === "error" && (
              <span className="text-accent" role="alert">
                Could not draft that just now. Try again.
              </span>
            )}
          </div>
          {state === "loading" && !draft && <div className="mt-3 h-32 animate-pulse bg-hover motion-reduce:animate-none" />}
          {draft && (
            <div className="mt-3">
              <pre className="border border-line bg-background p-4 font-sans whitespace-pre-wrap">
                {draft}
              </pre>
              <p className="mt-2 text-muted">A draft for you to edit and send. Nothing has been sent.</p>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label={title}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-lg bg-surface p-0 text-foreground"
    >
      <div className="flex h-full flex-col p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-xl font-bold">{title}</h2>
          <button className={button} onClick={onClose}>
            Close
          </button>
        </div>
        <div className="mt-4 -m-1 min-h-0 flex-1 overflow-y-auto p-1">{children}</div>
      </div>
    </dialog>
  );
}

function SourceSheet({ commitment, source, onClose }: { commitment: Commitment; source: Source; onClose: () => void }) {
  const at = source.body.toLowerCase().indexOf(commitment.quote.toLowerCase());
  return (
    <Sheet title={source.subject} onClose={onClose}>
      <p className="text-muted">
        {source.kind === "call-note" ? "Call note" : source.kind === "contract" ? "Contract" : "Email"}, {source.date}
        {source.from && `. From ${source.from} to ${source.to}.`}
      </p>
      <p className="mt-4 leading-relaxed whitespace-pre-wrap">
        {at < 0 ? (
          source.body
        ) : (
          <>
            {source.body.slice(0, at)}
            <mark className="bg-mark px-0.5 font-medium text-foreground">
              {source.body.slice(at, at + commitment.quote.length)}
            </mark>
            {source.body.slice(at + commitment.quote.length)}
          </>
        )}
      </p>
      <p className="mt-6 border-t border-line pt-4">
        Read as: <span className="font-medium">{commitment.madeBy}</span> promised{" "}
        <span className="font-medium">{commitment.madeTo}</span> {commitment.summary}
        {commitment.status === "tentative" && " (not confirmed, so not counted)"}.
      </p>
    </Sheet>
  );
}

function AddSheet({
  onClose,
  onAdded,
}: {
  onClose: () => void;
  onAdded: (source: Source, commitments: Commitment[]) => void;
}) {
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "loading">("idle");
  const [message, setMessage] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("loading");
    setMessage(null);
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error);
      if (data.commitments.length === 0) {
        setMessage("No promises in that one. Nothing was added.");
      } else {
        onAdded(data.source, data.commitments);
        onClose();
      }
    } catch (error) {
      setMessage(error instanceof Error && error.message ? error.message : "Could not read that just now. Try again.");
    }
    setState("idle");
  };

  return (
    <Sheet title="Add a conversation" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-2">
        <label htmlFor="text" className="font-medium">
          Email, call note or contract clause
        </label>
        <textarea
          id="text"
          required
          rows={12}
          maxLength={8000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="border border-edge bg-background p-3"
        />
        <p className="text-muted">
          Paste it as it is. Promises are pulled out and checked against everything already in the ledger.
        </p>
        {message && (
          <p className="text-accent" role="alert">
            {message}
          </p>
        )}
        <div className="mt-2 flex gap-2">
          <button type="submit" className={primary} disabled={state === "loading"}>
            {state === "loading" ? "Reading" : "Read it"}
          </button>
          <button type="button" className={button} onClick={() => setText(EXAMPLE)}>
            Use an example
          </button>
        </div>
      </form>
    </Sheet>
  );
}
