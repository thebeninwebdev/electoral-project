"use client";

import { useRef, useState, useSyncExternalStore } from "react";

const KEY = "electoral-project:evergreen-simulation:v1";
const CANDIDATES = [
  {
    id: "a",
    name: "Candidate A",
    party: "Learning Alliance",
    platform: "Expand rural libraries and teacher training.",
    votes: 142,
  },
  {
    id: "b",
    name: "Candidate B",
    party: "Transit Union",
    platform: "Connect farming communities to regional markets.",
    votes: 118,
  },
  {
    id: "c",
    name: "Candidate C",
    party: "Water Coalition",
    platform: "Fund community wells and water testing.",
    votes: 97,
  },
] as const;

type CandidateId = (typeof CANDIDATES)[number]["id"];
const sampleTotal = CANDIDATES.reduce(
  (sum, candidate) => sum + candidate.votes,
  0,
);

function readChoice() {
  try {
    const stored = window.sessionStorage.getItem(KEY);
    return CANDIDATES.find(({ id }) => id === stored)?.id ?? null;
  } catch {
    return null;
  }
}

// Render the same placeholder on the server and during hydration.
const subscribe = () => () => {};
export function EvergreenVotingSimulation() {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return ready ? (
    <PracticeBallot />
  ) : (
    <p className="mt-8" role="status">
      Loading your practice session…
    </p>
  );
}

function PracticeBallot() {
  const [vote, setVote] = useState(readChoice);
  const [selected, setSelected] = useState<CandidateId | "">("");
  const [reviewing, setReviewing] = useState(false);
  const [notice, setNotice] = useState("");
  const [warning, setWarning] = useState("");
  const title = useRef<HTMLHeadingElement>(null);

  function save(choice: CandidateId | null) {
    setVote(choice);
    try {
      if (choice) window.sessionStorage.setItem(KEY, choice);
      else window.sessionStorage.removeItem(KEY);
      setWarning("");
    } catch {
      setWarning(
        "Tab storage is unavailable. Reloading may lose your changes or restore an earlier choice.",
      );
    }
  }

  function confirmVote() {
    if (vote) {
      setNotice(
        "Duplicate blocked by the local practice check. Your tally is unchanged. The original system checks participation on the server.",
      );
      return;
    }
    if (!selected || !reviewing) return;
    save(selected);
    setReviewing(false);
    setNotice(
      "Your practice vote stays in this tab. No ballot was sent to the server.",
    );
    title.current?.focus();
  }

  function reset() {
    save(null);
    setSelected("");
    setReviewing(false);
    setNotice("Simulation restarted. You can choose again.");
    title.current?.focus();
  }

  return (
    <div className="mt-9 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
      <section className="portal-panel" aria-labelledby="practice-ballot-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="eyebrow">Practice ballot</p>
          <span className="status-badge bg-emerald-50 text-emerald-800">
            {vote
              ? "3 / 3 · Submitted"
              : reviewing
                ? "2 / 3 · Review"
                : "1 / 3 · Choose"}
          </span>
        </div>
        <h2
          ref={title}
          tabIndex={-1}
          id="practice-ballot-title"
          className="mt-3 text-2xl font-semibold"
        >
          {vote
            ? "Practice ballot submitted"
            : reviewing
              ? "Review your choice"
              : "Choose a candidate"}
        </h2>
        <p className="mt-3 text-sm leading-7 text-slate-600">
          Your choice is saved in this tab when you confirm. Restart before
          handing a shared device to someone else.
        </p>
        {vote ? (
          <div className="mt-7 rounded border border-emerald-200 bg-emerald-50 p-5">
            <p className="mt-2 text-sm leading-7 text-emerald-900">
              You selected{" "}
              {CANDIDATES.find((candidate) => candidate.id === vote)?.name}. The
              local demonstration now prevents another submission until you
              deliberately reset it.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                className="portal-button"
                onClick={confirmVote}
              >
                Attempt a second vote
              </button>
              <button
                type="button"
                className="portal-secondary text-emerald-950"
                onClick={reset}
              >
                Restart simulation
              </button>
            </div>
          </div>
        ) : (
          <>
            <fieldset
              className="mt-7 min-w-0 space-y-3"
              hidden={reviewing}
              disabled={reviewing}
            >
              <legend className="mb-3 font-semibold">
                Select one fictional candidate
              </legend>
              {CANDIDATES.map((candidate) => (
                <label
                  key={candidate.id}
                  className="flex cursor-pointer items-center gap-4 rounded border border-slate-200 p-4 transition-colors hover:bg-slate-50 has-checked:border-emerald-700 has-checked:bg-emerald-50"
                >
                  <input
                    type="radio"
                    name="demo-candidate"
                    value={candidate.id}
                    checked={selected === candidate.id}
                    onChange={() => setSelected(candidate.id)}
                    className="h-5 w-5 shrink-0 accent-emerald-700"
                  />
                  <span>
                    <span className="block font-semibold">
                      {candidate.name}
                    </span>
                    <span className="mt-1 block text-xs text-slate-600">
                      {candidate.party}
                    </span>
                    <span className="mt-1 block text-sm text-slate-700">
                      {candidate.platform}
                    </span>
                  </span>
                </label>
              ))}
            </fieldset>
            {reviewing && selected ? (
              <div className="mt-6 rounded border border-amber-300 bg-amber-50 p-4">
                <h3 className="font-semibold text-amber-950">
                  {
                    CANDIDATES.find((candidate) => candidate.id === selected)
                      ?.party
                  }
                </h3>
                <p className="mt-2 text-sm text-amber-950">
                  You selected{" "}
                  {
                    CANDIDATES.find((candidate) => candidate.id === selected)
                      ?.name
                  }
                  . Confirm to add one sample vote to this browser session.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    className="portal-button"
                    onClick={confirmVote}
                  >
                    Confirm practice vote
                  </button>
                  <button
                    type="button"
                    className="portal-secondary text-amber-950"
                    onClick={() => {
                      setReviewing(false);
                      title.current?.focus();
                    }}
                  >
                    Change selection
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="portal-button mt-6 disabled:opacity-50"
                disabled={!selected}
                onClick={() => {
                  setReviewing(true);
                  setNotice("");
                  title.current?.focus();
                }}
              >
                Review selected candidate
              </button>
            )}
          </>
        )}
        {warning && (
          <p role="alert" className="mt-4 text-sm text-amber-900">
            {warning}
          </p>
        )}
        {notice && (
          <p
            className="mt-5 rounded bg-slate-100 p-3 text-sm leading-6"
            role="status"
            aria-live="polite"
          >
            {notice}
          </p>
        )}
      </section>
      <div className="space-y-6">
        <section className="portal-panel">
          <p className="eyebrow">This tab only</p>
          <h2 className="mt-3 text-xl font-semibold">Practice tally</h2>
          <p className="mt-2 text-sm text-slate-600">
            Your confirmed choice adds one vote here.
          </p>
          <div className="mt-5 space-y-3">
            {CANDIDATES.map((candidate) => (
              <div
                key={candidate.id}
                className="flex items-center justify-between border-b border-slate-100 pb-3 text-sm"
              >
                <span>{candidate.name}</span>
                <span className="font-semibold tabular-nums">
                  {vote === candidate.id ? "1 vote" : "0 votes"}
                </span>
              </div>
            ))}
          </div>
        </section>
        <section className="portal-panel">
          <p className="eyebrow">Separate example</p>
          <h2 className="mt-3 text-xl font-semibold">
            Fictional election results
          </h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">
            Fabricated totals from a separate, completed example. These are not
            real election results, and your practice vote cannot change them.
          </p>
          <div className="mt-5 space-y-4">
            {CANDIDATES.map((candidate) => {
              const percentage = (candidate.votes / sampleTotal) * 100;
              return (
                <div key={candidate.name}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span>{candidate.name}</span>
                    <span className="tabular-nums">
                      {candidate.votes} · {percentage.toFixed(1)}%
                    </span>
                  </div>
                  <div
                    className="mt-2 h-2 overflow-hidden rounded bg-slate-100"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full rounded bg-emerald-700"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-xs text-slate-500">
            {sampleTotal} fictional votes in total.
          </p>
        </section>
      </div>
    </div>
  );
}
