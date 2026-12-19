"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  SAMPLE_CANDIDATES,
  SAMPLE_TOTAL,
  type DemoElection,
} from "@/lib/simulation/demo-data";

type CandidateId = (typeof SAMPLE_CANDIDATES)[number]["id"];
type Panel = "overview" | "ballot" | "participation" | "results";

const VOTER_KEY = "electoral-project:fictional-voter-session:v1";
const VOTE_KEY = "electoral-project:evergreen-simulation:v1";

function readSession() {
  try {
    return window.sessionStorage.getItem(VOTER_KEY) === "active";
  } catch {
    return false;
  }
}

function readVote(): CandidateId | null {
  try {
    const choice = window.sessionStorage.getItem(VOTE_KEY);
    return SAMPLE_CANDIDATES.find((candidate) => candidate.id === choice)?.id ?? null;
  } catch {
    return null;
  }
}

// Wait until hydration before reading browser tab storage.
const subscribe = () => () => {};
export function SampleVoterWorkflow({ examples }: { examples: DemoElection[] }) {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  return hydrated ? <Workflow examples={examples} /> : (
    <p className="portal-panel mt-8" role="status">Opening the fictional voter environment…</p>
  );
}

function Workflow({ examples }: { examples: DemoElection[] }) {
  const [entered, setEntered] = useState(readSession);
  const [vote, setVote] = useState(readVote);
  const [panel, setPanel] = useState<Panel>("overview");
  const [selected, setSelected] = useState<CandidateId | "">("");
  const [review, setReview] = useState(false);
  const [notice, setNotice] = useState("");
  const [storageWarning, setStorageWarning] = useState("");
  const titleRef = useRef<HTMLHeadingElement>(null);
  const activeExample = examples.find((e) => e.effectiveStatus === "ongoing");

  function persist(key: string, value: string | null) {
    try {
      if (value === null) window.sessionStorage.removeItem(key);
      else window.sessionStorage.setItem(key, value);
      setStorageWarning("");
    } catch {
      setStorageWarning("Browser tab storage is unavailable. Your simulated session may not survive a reload.");
    }
  }

  function openAsSampleVoter() {
    setEntered(true);
    persist(VOTER_KEY, "active");
    setPanel("overview");
    setNotice("You are exploring as a fictional voter. No account was created.");
  }

  function choosePanel(next: Panel) {
    setPanel(next);
    setNotice("");
    setReview(false);
  }

  function confirm() {
    if (vote) {
      setNotice("Second practice vote blocked. Your browser tab already contains a practice choice.");
      return;
    }
    if (!review || !selected) return;
    persist(VOTE_KEY, selected);
    setVote(selected);
    setReview(false);
    setPanel("participation");
    setNotice("Practice ballot recorded in this browser tab only. Nothing was submitted to the election database.");
    titleRef.current?.focus();
  }

  function resetBallot() {
    persist(VOTE_KEY, null);
    setVote(null);
    setSelected("");
    setReview(false);
    setPanel("overview");
    setNotice("The fictional voting exercise has restarted. You can try another candidate.");
  }

  function leave() {
    persist(VOTER_KEY, null);
    setEntered(false);
    setPanel("overview");
    setNotice("");
    setReview(false);
  }

  if (!entered) {
    return (
      <section className="portal-panel mt-8 max-w-3xl">
        <p className="eyebrow">Step 1 · Sample voter access</p>
        <h2 className="mt-3 text-2xl font-semibold">Enter as a fictional voter</h2>
        <p className="mt-4 text-sm leading-7 text-slate-600">
          Experience the signed-in voter workflow without creating an account.
          The sample voter is an invented persona. This is not Better Auth login,
          identity verification or permission to submit a real election ballot.
        </p>
        <dl className="mt-5 divide-y rounded border border-slate-200 text-sm">
          <div className="flex justify-between gap-3 p-3">
            <dt className="text-slate-600">Sample voter</dt>
            <dd className="font-semibold">Demo Voter 001</dd>
          </div>
          <div className="flex justify-between gap-3 p-3">
            <dt className="text-slate-600">Demonstration eligibility</dt>
            <dd className="font-semibold">Active · Fictional national race</dd>
          </div>
        </dl>
        <button type="button" className="portal-button mt-6" onClick={openAsSampleVoter}>
          Enter demo voter dashboard
        </button>
        <p className="mt-4 text-xs leading-6 text-slate-500">
          To test the actual server-authenticated system, use the separate{" "}
          <Link href="/login" className="font-semibold text-emerald-800 underline">
            research-system login
          </Link>
          {" "}with an existing activated test account.
        </p>
      </section>
    );
  }

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="portal-panel h-fit">
        <p className="eyebrow">Demo voter account</p>
        <p className="mt-2 text-lg font-semibold">Demo Voter 001</p>
        <p className="mt-1 text-xs text-slate-500">
          Fictional · Not authenticated
        </p>
        <nav className="mt-6 flex flex-col gap-2" aria-label="Fictional voter navigation">
          {([
            ["overview", "Dashboard"],
            ["ballot", "My election and ballot"],
            ["participation", "My participation"],
            ["results", "Example results"],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-current={panel === value ? "page" : undefined}
              onClick={() => choosePanel(value)}
              className={
                "rounded border px-3 py-3 text-left text-sm font-semibold " +
                (panel === value
                  ? "border-emerald-700 bg-emerald-50 text-emerald-950"
                  : "border-slate-200 text-slate-700 hover:bg-slate-50")
              }
            >
              {label}
            </button>
          ))}
        </nav>
        <button type="button" onClick={leave} className="mt-7 text-sm font-semibold text-emerald-800 underline">
          Leave demo voter view
        </button>
      </aside>
      <section aria-live="polite" className="min-w-0">
        <div className="mb-5 border-l-4 border-amber-500 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          Academic sandbox: sample users, elections and ballots are fictional.
          The recorded vote exists in this browser tab only.
        </div>
        {storageWarning && <p role="alert" className="mb-5 text-sm text-amber-900">{storageWarning}</p>}
        {notice && <p role="status" className="mb-5 rounded bg-slate-100 p-4 text-sm">{notice}</p>}
        {panel === "overview" && (
          <div className="portal-panel">
            <p className="eyebrow">Fictional voter overview</p>
            <h2 ref={titleRef} tabIndex={-1} className="mt-3 text-2xl font-semibold">
              Welcome, Demo Voter.
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              You can explore a sample national race regardless of the date or
              condition of the research database. All sample dates are illustrative.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <div className="rounded border border-slate-200 p-4">
                <p className="text-xs text-slate-600">Sample open races</p>
                <p className="mt-2 text-3xl font-semibold">1</p>
              </div>
              <div className="rounded border border-slate-200 p-4">
                <p className="text-xs text-slate-600">Practice participation</p>
                <p className="mt-2 text-3xl font-semibold">{vote ? 1 : 0}</p>
              </div>
              <div className="rounded border border-slate-200 p-4">
                <p className="text-xs text-slate-600">Upcoming examples</p>
                <p className="mt-2 text-3xl font-semibold">1</p>
              </div>
            </div>
            <div className="mt-7 rounded border border-slate-200 p-5">
              <p className="eyebrow">Available practice race</p>
              <h3 className="mt-3 text-xl font-semibold">
                {activeExample?.title ?? "Presidential voting exercise"}
              </h3>
              <p className="mt-2 text-sm leading-7 text-slate-600">
                The illustrative election is always open for this fictional voter.
                Selecting a candidate requires reviewing and confirming your choice.
              </p>
              <button type="button" className="portal-button mt-5" onClick={() => choosePanel(vote ? "participation" : "ballot")}>
                {vote ? "View practice participation" : "View practice ballot"}
              </button>
            </div>
            <p className="mt-6 text-xs text-slate-600">
              This simulated dashboard is separate from{" "}
              <Link href="/dashboard" className="text-emerald-800 underline">
                the real voter dashboard
              </Link>.
            </p>
          </div>
        )}
        {panel === "ballot" && (
          <div className="portal-panel">
            <p className="eyebrow">Demonstration · Presidential race</p>
            <h2 ref={titleRef} tabIndex={-1} className="mt-3 text-2xl font-semibold">
              {vote ? "You have completed this sample ballot" : review ? "Review your sample ballot" : "Choose a fictional candidate"}
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              One practice choice is permitted per tab until you restart. This
              client-side limit is not a secure one-vote-per-person control.
            </p>
            {vote ? (
              <div className="mt-6 space-y-4">
                <p className="rounded bg-emerald-50 p-4 text-sm text-emerald-950">
                  Practice choice recorded for{" "}
                  {SAMPLE_CANDIDATES.find((candidate) => candidate.id === vote)?.name}.
                </p>
                <button type="button" className="portal-button" onClick={confirm}>
                  Try a duplicate vote
                </button>
                <button type="button" className="portal-secondary ml-3" onClick={resetBallot}>
                  Restart practice
                </button>
              </div>
            ) : review && selected ? (
              <div className="mt-6 rounded border border-amber-300 bg-amber-50 p-5">
                <p className="font-semibold">Confirm your selection</p>
                <p className="mt-3 text-sm">
                  {SAMPLE_CANDIDATES.find((candidate) => candidate.id === selected)?.name}
                  {" "}—{" "}
                  {SAMPLE_CANDIDATES.find((candidate) => candidate.id === selected)?.party}
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button type="button" className="portal-button" onClick={confirm}>
                    Confirm practice vote
                  </button>
                  <button type="button" className="portal-secondary" onClick={() => setReview(false)}>
                    Change selection
                  </button>
                </div>
              </div>
            ) : (
              <>
                <fieldset className="mt-6 space-y-3">
                  <legend className="mb-3 font-semibold">Fictional presidential candidates</legend>
                  {SAMPLE_CANDIDATES.map((candidate) => (
                    <label key={candidate.id} className="flex cursor-pointer gap-3 rounded border border-slate-200 p-4 has-checked:border-emerald-700 has-checked:bg-emerald-50">
                      <input
                        type="radio"
                        name="sample-voter-candidate"
                        value={candidate.id}
                        checked={selected === candidate.id}
                        onChange={() => setSelected(candidate.id)}
                        className="mt-1 size-4 accent-emerald-700"
                      />
                      <span>
                        <span className="block font-semibold">{candidate.name} · {candidate.party}</span>
                        <span className="mt-1 block text-sm text-slate-600">{candidate.platform}</span>
                      </span>
                    </label>
                  ))}
                </fieldset>
                <button
                  type="button"
                  className="portal-button mt-6 disabled:opacity-50"
                  disabled={!selected}
                  onClick={() => setReview(true)}
                >
                  Review practice ballot
                </button>
              </>
            )}
          </div>
        )}
        {panel === "participation" && (
          <div className="portal-panel">
            <p className="eyebrow">Fictional voter account · Private practice status</p>
            <h2 ref={titleRef} tabIndex={-1} className="mt-3 text-2xl font-semibold">My practice participation</h2>
            {vote ? (
              <>
                <p className="mt-5 rounded bg-emerald-50 p-4 text-sm font-semibold text-emerald-900">
                  Practice ballot received in this tab · 1 of 1 sample races
                </p>
                <p className="mt-4 text-sm leading-7 text-slate-600">
                  This screen illustrates a participation record. Unlike the
                  original application, your sample choice is visible and editable
                  in browser storage. No real submission receipt was generated.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button type="button" className="portal-button" onClick={() => choosePanel("results")}>
                    View example results
                  </button>
                  <button type="button" className="portal-secondary" onClick={() => choosePanel("ballot")}>
                    Try second submission
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="mt-5 text-sm leading-7 text-slate-600">
                  No practice vote has been submitted in this browser tab.
                </p>
                <button type="button" className="portal-button mt-5" onClick={() => choosePanel("ballot")}>
                  Start a practice ballot
                </button>
              </>
            )}
          </div>
        )}
        {panel === "results" && (
          <div className="portal-panel">
            <p className="eyebrow">Fixed illustrative totals · Fictional example</p>
            <h2 ref={titleRef} tabIndex={-1} className="mt-3 text-2xl font-semibold">Completed sample results</h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              These {SAMPLE_TOTAL} fictional votes illustrate results presentation.
              Your local practice choice does not change this separate example.
            </p>
            <div className="mt-6 space-y-5">
              {SAMPLE_CANDIDATES.map((candidate) => {
                const percentage = (candidate.votes / SAMPLE_TOTAL) * 100;
                return (
                  <div key={candidate.id}>
                    <div className="flex justify-between gap-3 text-sm">
                      <span className="font-semibold">{candidate.name}</span>
                      <span className="tabular-nums">{candidate.votes} votes · {percentage.toFixed(1)}%</span>
                    </div>
                    <div className="mt-2 h-3 rounded bg-slate-100" aria-hidden="true">
                      <div className="h-3 rounded bg-emerald-700" style={{ width: percentage + "%" }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <button type="button" className="portal-button mt-7" onClick={() => choosePanel("overview")}>
              Return to sample dashboard
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
