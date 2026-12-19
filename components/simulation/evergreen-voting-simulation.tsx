"use client";

import { useEffect, useState } from "react";

const KEY = "electoral-project:evergreen-simulation:v1";
const CANDIDATES = [
  { id: "a", name: "Candidate A", party: "Fictional Group A" },
  { id: "b", name: "Candidate B", party: "Fictional Group B" },
  { id: "c", name: "Candidate C", party: "Fictional Group C" },
] as const;

type CandidateId = (typeof CANDIDATES)[number]["id"];
type DemoState = { votedFor: CandidateId | null; counts: Record<CandidateId, number> };

function freshDemo(): DemoState {
  return { votedFor: null, counts: { a: 0, b: 0, c: 0 } };
}

function isCandidateId(value: unknown): value is CandidateId {
  return CANDIDATES.some((candidate) => candidate.id === value);
}

function readDemo(): DemoState {
  try {
    const stored = window.localStorage.getItem(KEY);
    if (!stored) return freshDemo();
    const value: unknown = JSON.parse(stored);
    if (!value || typeof value !== "object") return freshDemo();
    const record = value as Partial<DemoState>;
    if (record.votedFor !== null && !isCandidateId(record.votedFor)) return freshDemo();
    if (!record.counts) return freshDemo();
    if (!CANDIDATES.every(({ id }) => {
      const count = record.counts?.[id];
      return typeof count === "number" && Number.isInteger(count) && count >= 0;
    })) {
      return freshDemo();
    }
    // This tutorial contains at most one vote per browser session.
    const counts = record.counts as Record<CandidateId, number>;
    if (Object.values(counts).reduce((sum, n) => sum + n, 0) !== (record.votedFor ? 1 : 0)) {
      return freshDemo();
    }
    return { votedFor: record.votedFor ?? null, counts };
  } catch {
    return freshDemo();
  }
}

const sampleTallies = [
  { label: "Candidate A", votes: 142 },
  { label: "Candidate B", votes: 118 },
  { label: "Candidate C", votes: 97 },
];

export function EvergreenVotingSimulation() {
  const [demo, setDemo] = useState<DemoState | null>(null);
  const [selected, setSelected] = useState<CandidateId | "">("");
  const [reviewing, setReviewing] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setDemo(readDemo());
  }, []);

  function save(next: DemoState) {
    setDemo(next);
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      setNotice("Browser storage is unavailable. This session may not survive a page reload.");
    }
  }

  function confirmVote() {
    if (!demo) return;
    if (demo.votedFor) {
      setNotice("A ballot is already recorded in this browser demonstration. You cannot vote again without resetting.");
      return;
    }
    if (!isCandidateId(selected) || !reviewing) return;
    save({ votedFor: selected, counts: { ...demo.counts, [selected]: 1 } });
    setReviewing(false);
    setNotice("Your fictional ballot was recorded in this browser only. No election database was changed.");
  }

  function reset() {
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      // The in-memory demonstration can still restart.
    }
    setDemo(freshDemo());
    setSelected("");
    setReviewing(false);
    setNotice("A new practice session has started. Previous simulated votes were discarded.");
  }

  return (
    <div className="mt-9 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
      <section className="portal-panel" aria-labelledby="practice-ballot-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="eyebrow">Practice ballot</p>
          <span className="status-badge bg-emerald-50 text-emerald-800">Always available</span>
        </div>
        <h2 id="practice-ballot-title" className="mt-3 text-2xl font-semibold">
          Fictional presidential election
        </h2>
        <p className="mt-3 text-sm leading-7 text-slate-600">
          Choose one fictional candidate to explore the ballot workflow.
          Each browser has its own independent practice session.
        </p>
        {!demo ? (
          <p className="mt-8 text-sm text-slate-600" role="status">Loading your practice session…</p>
        ) : demo.votedFor ? (
          <div className="mt-7 rounded border border-emerald-200 bg-emerald-50 p-5">
            <h3 className="text-lg font-semibold text-emerald-950">Practice ballot submitted</h3>
            <p className="mt-2 text-sm leading-7 text-emerald-900">
              You selected {CANDIDATES.find((candidate) => candidate.id === demo.votedFor)?.name}.
              The local demonstration now prevents another submission until you deliberately reset it.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" className="portal-button" onClick={() => setNotice("Duplicate blocked in this browser walkthrough. The real voting prototype uses server-side validation and a database uniqueness constraint; this sandbox does not.")}>
                Attempt a second vote
              </button>
              <button type="button" className="portal-secondary text-emerald-950" onClick={reset}>
                Start a new practice session
              </button>
            </div>
          </div>
        ) : (
          <>
            <fieldset className="mt-7 space-y-3" disabled={reviewing}>
              <legend className="mb-3 font-semibold">Select one candidate</legend>
              {CANDIDATES.map((candidate) => (
                <label key={candidate.id} className="flex cursor-pointer items-center gap-4 rounded border border-slate-200 p-4 transition-colors hover:bg-slate-50">
                  <input
                    type="radio"
                    name="demo-candidate"
                    value={candidate.id}
                    checked={selected === candidate.id}
                    onChange={() => setSelected(candidate.id)}
                    className="h-4 w-4 accent-emerald-700"
                  />
                  <span>
                    <span className="block font-semibold">{candidate.name}</span>
                    <span className="mt-1 block text-xs text-slate-600">{candidate.party} · Invented for demonstration</span>
                  </span>
                </label>
              ))}
            </fieldset>
            {reviewing && isCandidateId(selected) ? (
              <div className="mt-6 rounded border border-amber-300 bg-amber-50 p-4">
                <h3 className="font-semibold text-amber-950">Review your fictional choice</h3>
                <p className="mt-2 text-sm text-amber-950">
                  You selected {CANDIDATES.find((candidate) => candidate.id === selected)?.name}. Confirm to add one sample vote to this browser session.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button type="button" className="portal-button" onClick={confirmVote}>Confirm practice vote</button>
                  <button type="button" className="portal-secondary text-amber-950" onClick={() => setReviewing(false)}>Change selection</button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="portal-button mt-6"
                disabled={!isCandidateId(selected)}
                onClick={() => { setReviewing(true); setNotice(""); }}
              >
                Review selected candidate
              </button>
            )}
          </>
        )}
        {notice && <p className="mt-5 rounded bg-slate-100 p-3 text-sm leading-6" role="status" aria-live="polite">{notice}</p>}
      </section>
      <div className="space-y-6">
        <section className="portal-panel">
          <p className="eyebrow">Your isolated practice session</p>
          <h2 className="mt-3 text-xl font-semibold">Practice tally</h2>
          <p className="mt-2 text-sm text-slate-600">Only votes cast in this browser demonstration appear below.</p>
          <div className="mt-5 space-y-3">
            {CANDIDATES.map((candidate) => (
              <div key={candidate.id} className="flex items-center justify-between border-b border-slate-100 pb-3 text-sm">
                <span>{candidate.name}</span>
                <span className="font-semibold tabular-nums">{demo?.counts[candidate.id] ?? "—"} sample vote(s)</span>
              </div>
            ))}
          </div>
        </section>
        <section className="portal-panel">
          <p className="eyebrow">Permanent example</p>
          <h2 className="mt-3 text-xl font-semibold">Illustrative completed results</h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">
            Fabricated totals from a separate, completed example. These are not real election results, and your practice vote cannot change them.
          </p>
          <div className="mt-5 space-y-4">
            {sampleTallies.map((candidate) => {
              const percentage = (candidate.votes / 357) * 100;
              return (
                <div key={candidate.label}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span>{candidate.label}</span>
                    <span className="tabular-nums">{candidate.votes} · {percentage.toFixed(1)}%</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded bg-slate-100" aria-hidden="true">
                    <div className="h-full rounded bg-emerald-700" style={{ width: `${percentage}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-xs text-slate-500">357 fictional votes total · Example data never expires.</p>
        </section>
      </div>
    </div>
  );
}
