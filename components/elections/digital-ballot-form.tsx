"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { BallotCandidate } from "./ballot-form";

export type PublishedResult = {
  available: boolean;
  total: number;
  candidates: { id: string; name: string; party?: string; votes: number }[];
};

function Portrait({ candidate, large = false }: { candidate: BallotCandidate; large?: boolean }) {
  const valid = candidate.photograph?.startsWith("/") && !candidate.photograph.startsWith("//");
  return (
    <span className={`candidate-portrait ${large ? "candidate-portrait--large" : ""}`}>
      {valid ? <Image src={candidate.photograph!} alt={`Portrait of ${candidate.fullName}`} fill sizes={large ? "160px" : "80px"} /> : <span aria-label="No candidate photograph available">{candidate.fullName.split(" ").slice(0, 2).map((part) => part[0]).join("")}</span>}
    </span>
  );
}

function CandidateSheet({ candidate, onClose, returnFocus }: { candidate: BallotCandidate; onClose: () => void; returnFocus: React.RefObject<HTMLButtonElement | null> }) {
  const close = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const trigger = returnFocus.current;
    close.current?.focus();
    return () => trigger?.focus();
  }, [returnFocus]);
  function handleKeys(event: React.KeyboardEvent) {
    if (event.key === "Escape") onClose();
    if (event.key !== "Tab" || !panel.current) return;
    const controls = [...panel.current.querySelectorAll<HTMLElement>('button, a, input, [tabindex]:not([tabindex="-1"])')];
    const first = controls[0], last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
  return (
    <div className="sheet-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section ref={panel} className="candidate-sheet" role="dialog" aria-modal="true" aria-labelledby="candidate-sheet-title" onKeyDown={handleKeys}>
        <button ref={close} className="sheet-close" onClick={onClose} aria-label="Close candidate information">×</button>
        <Portrait candidate={candidate} large />
        <p className="ballot-position">Ballot position {candidate.ballotPosition}</p>
        <h2 id="candidate-sheet-title">{candidate.fullName}</h2>
        <p className="candidate-sheet__party">{candidate.partyId?.name ?? "Independent"}{candidate.partyId?.abbreviation ? ` (${candidate.partyId.abbreviation})` : ""}</p>
        {candidate.runningMate && <p><strong>{candidate.runningMate.title}</strong><br />{candidate.runningMate.fullName}</p>}
        {candidate.biography && <div><h3>Biography</h3><p>{candidate.biography}</p></div>}
        {candidate.manifesto && <div><h3>Manifesto</h3><p>{candidate.manifesto}</p></div>}
        {!candidate.biography && !candidate.manifesto && <p className="muted-copy">No additional candidate information is available.</p>}
      </section>
    </div>
  );
}

function BallotDrop({ practiceMode }: { practiceMode: boolean }) {
  return (
    <div className="ballot-ceremony" aria-hidden="true">
      <div className="ceremony-glow" />
      <div className="folding-ballot">
        <span className="folding-ballot__label">{practiceMode ? "PRACTICE" : "BALLOT"}</span>
        <span className="folding-ballot__fold" />
      </div>
      <div className="ballot-box">
        <div className="ballot-box__top"><span /></div>
        <div className="ballot-box__front"><span className="ballot-box__seal">NEP</span></div>
      </div>
      <svg className="ceremony-check" viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" /><path d="m18 33 9 9 20-22" /></svg>
    </div>
  );
}

function ElectionResults({ result }: { result: PublishedResult }) {
  if (!result.available) return <p className="results-unavailable">Published results are not available for this election.</p>;
  const sorted = [...result.candidates].sort((a, b) => b.votes - a.votes);
  return (
    <section className="replay-results" aria-labelledby="published-result-title">
      <p className="section-kicker">Published fictional result</p>
      <h2 id="published-result-title">Original election outcome</h2>
      <p>{result.total.toLocaleString("en-NG")} sample votes were recorded. Your practice ballot is separate and is not included below.</p>
      <div className="result-list">
        {sorted.map((candidate, index) => {
          const percent = result.total ? candidate.votes / result.total * 100 : 0;
          return <div className="result-row" key={candidate.id}>
            <div><strong>{candidate.name}</strong>{index === 0 && <span>Winner</span>}<small>{candidate.party}</small></div>
            <p>{candidate.votes.toLocaleString("en-NG")} <span>{percent.toFixed(1)}%</span></p>
            <div className="result-track" aria-label={`${candidate.name}: ${percent.toFixed(1)} percent`}><span style={{ width: `${percent}%` }} /></div>
          </div>;
        })}
      </div>
    </section>
  );
}

export function DigitalBallotForm({
  raceId,
  raceTitle,
  jurisdiction,
  candidates,
  submitEndpoint,
  statusEndpoint,
  practiceMode = false,
  publishedResult,
  onReplayAgain,
}: {
  raceId: string;
  raceTitle: string;
  jurisdiction: string;
  candidates: BallotCandidate[];
  submitEndpoint?: string;
  statusEndpoint: string;
  practiceMode?: boolean;
  publishedResult?: PublishedResult;
  onReplayAgain?: () => void;
}) {
  const [candidateId, setCandidateId] = useState("");
  const [step, setStep] = useState<"selecting" | "reviewing" | "submitting" | "checking" | "revealing" | "success">("selecting");
  const [details, setDetails] = useState<BallotCandidate | null>(null);
  const [error, setError] = useState("");
  const infoButton = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const selected = candidates.find((candidate) => candidate.id === candidateId);

  useEffect(() => {
    if (step !== "revealing") return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setStep("success"), reduce ? 0 : 2400);
    return () => window.clearTimeout(timer);
  }, [step]);

  useEffect(() => { if (step === "reviewing" || step === "success") heading.current?.focus(); }, [step]);

  async function castVote() {
    if (!candidateId || step !== "reviewing") return;
    setStep("submitting");
    setError("");
    try {
      const response = await fetch(submitEndpoint ?? `/api/voter/races/${raceId}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 409 && /already voted/i.test(body.message || "")) {
          setCandidateId("");
          setStep("success");
          return;
        }
        setError(body.message || "Your ballot was not accepted. Please review the election status.");
        setStep("reviewing");
        return;
      }
      setCandidateId("");
      setStep("revealing");
    } catch {
      setError("We couldn't confirm whether your ballot was received.");
      setStep("checking");
    }
  }

  async function checkStatus() {
    setError("");
    try {
      const response = await fetch(statusEndpoint, { cache: "no-store" });
      const body = await response.json();
      if (response.ok && (body.recorded || body.total > 0)) {
        setCandidateId("");
        setStep("revealing");
      } else {
        setError("No recorded ballot was found. You can return to review and try again.");
        setStep("reviewing");
      }
    } catch {
      setError("Voting status is still unavailable. Please wait before trying to cast another ballot.");
    }
  }

  if (!candidates.length) return <div className="ballot-empty"><h2>No candidates available</h2><p>This ballot cannot open until candidates are configured.</p><Link href="/dashboard">Return to elections</Link></div>;

  if (step === "revealing") return <section className="ceremony-screen" aria-live="polite"><p className="sr-only">Your ballot was accepted. Preparing confirmation.</p><BallotDrop practiceMode={practiceMode} /></section>;

  if (step === "success") return (
    <section className="vote-success" aria-live="polite">
      <div className="success-mark" aria-hidden="true">✓</div>
      <p className="section-kicker">Ballot accepted</p>
      <h1 ref={heading} tabIndex={-1}>{practiceMode ? "Your practice vote has been recorded." : "Your vote has been recorded."}</h1>
      <p>{practiceMode ? "You have completed this election replay. The published results remain unchanged." : "Thank you for participating in this election."}</p>
      <div className="success-actions">
        {practiceMode && publishedResult?.available && <a className="primary-action" href="#published-result-title">View election results</a>}
        <Link className={practiceMode ? "secondary-action" : "primary-action"} href="/dashboard">Return to elections</Link>
        {practiceMode && onReplayAgain && <button className="text-action" onClick={onReplayAgain}>Replay again</button>}
      </div>
      {practiceMode && publishedResult && <ElectionResults result={publishedResult} />}
    </section>
  );

  if (step === "reviewing" || step === "submitting" || step === "checking") return (
    <section className="ballot-review">
      <div className="progress-rail" aria-label="Voting progress"><span className="complete">Choose</span><span className="active">Review</span><span>Confirmation</span></div>
      <p className="section-kicker">Your ballot</p>
      <h1 ref={heading} tabIndex={-1}>Review your ballot</h1>
      <p>Make sure this is your choice before casting your vote.</p>
      <article className="paper-ballot">
        <header><span>Official academic simulation ballot</span><strong>{raceTitle}</strong><small>{jurisdiction}</small></header>
        <div className="paper-ballot__choice">
          {selected && <Portrait candidate={selected} large />}
          <div><span>Selected candidate</span><h2>{selected?.fullName}</h2><p>{selected?.partyId?.name ?? "Independent"}</p>{selected?.runningMate && <small>{selected.runningMate.title}: {selected.runningMate.fullName}</small>}</div>
          <div className="paper-check" aria-label="Selected">✓</div>
        </div>
        {practiceMode && <footer>Election replay · This practice ballot does not change the published result.</footer>}
      </article>
      {error && <p className="ballot-error" role="alert">{error}</p>}
      <div className="review-actions">
        <button className="secondary-action" disabled={step === "submitting"} onClick={() => { setError(""); setStep("selecting"); }}>Change selection</button>
        {step === "checking" ? <button className="primary-action" onClick={() => void checkStatus()}>Check voting status</button> : <button className="primary-action" disabled={step === "submitting"} onClick={() => void castVote()}>{step === "submitting" ? "Casting ballot…" : practiceMode ? "Cast practice vote" : "Cast my vote"}</button>}
      </div>
      <p className="finality-note">Once recorded, this ballot cannot be changed within {practiceMode ? "this replay" : "this election"}.</p>
    </section>
  );

  return (
    <section className="candidate-ballot">
      <div className="progress-rail" aria-label="Voting progress"><span className="active">Choose</span><span>Review</span><span>Confirmation</span></div>
      {practiceMode && <div className="replay-notice"><strong>Election replay</strong><span>Your practice vote will not change the published results.</span></div>}
      <h1>Who would you like to vote for?</h1>
      <p>Select one candidate to continue.</p>
      <fieldset className="candidate-grid">
        <legend className="sr-only">Candidates for {raceTitle}</legend>
        {candidates.map((candidate) => {
          const checked = candidate.id === candidateId;
          return <div className={`candidate-option ${checked ? "candidate-option--selected" : ""}`} key={candidate.id}>
            <label>
              <input type="radio" name="candidate" value={candidate.id} checked={checked} onChange={() => setCandidateId(candidate.id)} />
              <span className="candidate-radio" aria-hidden="true">{checked ? "✓" : candidate.ballotPosition}</span>
              <Portrait candidate={candidate} />
              <span className="candidate-copy"><strong>{candidate.fullName}</strong><span>{candidate.partyId?.name ?? "Independent"}</span><small>{candidate.partyId?.abbreviation}{candidate.runningMate ? ` · ${candidate.runningMate.title}: ${candidate.runningMate.fullName}` : ""}</small></span>
            </label>
            <button ref={details?.id === candidate.id ? infoButton : undefined} className="candidate-info" onClick={() => setDetails(candidate)}>Candidate information</button>
          </div>;
        })}
      </fieldset>
      <div className={`ballot-action-bar ${candidateId ? "ballot-action-bar--ready" : ""}`}>
        <p>{candidateId ? "1 candidate selected" : "Select a candidate to continue"}</p>
        <button disabled={!candidateId} onClick={() => setStep("reviewing")}>Review ballot</button>
      </div>
      {details && <CandidateSheet candidate={details} onClose={() => setDetails(null)} returnFocus={infoButton} />}
    </section>
  );
}
