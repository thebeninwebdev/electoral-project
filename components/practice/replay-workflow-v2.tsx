"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DigitalBallotForm, type PublishedResult } from "@/components/elections/digital-ballot-form";
import type { BallotCandidate } from "@/components/elections/ballot-form";

type SessionState = { status: number; sessionId: string; total: number; expiresAt: string };

export function ReplayWorkflowV2({ raceId, title, jurisdiction, candidates, publishedResult }: {
  raceId: string;
  title: string;
  jurisdiction: string;
  candidates: BallotCandidate[];
  publishedResult: PublishedResult;
}) {
  const [sessionId, setSessionId] = useState("");
  const [completed, setCompleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [message, setMessage] = useState("");
  const key = `electoral-project:replay:${raceId}`;

  const load = useCallback(async (id: string) => {
    const response = await fetch(`/api/practice/sessions/${id}`, { cache: "no-store" });
    if (!response.ok) return false;
    const body = await response.json() as SessionState;
    setSessionId(id);
    setCompleted(body.total > 0);
    return true;
  }, []);

  useEffect(() => {
    let active = true;
    const stored = sessionStorage.getItem(key);
    if (!stored) {
      queueMicrotask(() => { if (active) setLoading(false); });
      return () => { active = false; };
    }
    // Restoring an external session is the synchronization this effect owns.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(stored).then((valid) => {
      if (!active) return;
      if (!valid) sessionStorage.removeItem(key);
      setLoading(false);
    }).catch(() => setLoading(false));
    return () => { active = false; };
  }, [key, load]);

  async function begin() {
    if (starting) return;
    setStarting(true);
    setMessage("");
    try {
      const response = await fetch("/api/practice/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raceId, idempotencyKey: crypto.randomUUID() }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "The replay could not be started.");
      sessionStorage.setItem(key, body.sessionId);
      setSessionId(body.sessionId);
      setCompleted(false);
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "The replay could not be started.");
    } finally {
      setStarting(false);
    }
  }

  if (loading) return <div className="workspace-loading" role="status">Preparing your ballot…</div>;

  if (completed) return (
    <section className="vote-success compact-success">
      <div className="success-mark" aria-hidden="true">✓</div>
      <p className="section-kicker">Replay complete</p>
      <h1>Your practice vote has been recorded.</h1>
      <p>This replay is complete. The published results remain unchanged.</p>
      <div className="success-actions"><button className="primary-action" onClick={() => void begin()} disabled={starting}>{starting ? "Starting…" : "Replay again"}</button><Link className="secondary-action" href="/dashboard">Return to elections</Link></div>
      {publishedResult.available && <div className="published-result-link"><Link href="/results">View the published fictional result</Link><span>{publishedResult.total.toLocaleString("en-NG")} sample votes</span></div>}
    </section>
  );

  if (!sessionId) return (
    <section className="replay-start">
      <p className="section-kicker">Election replay</p>
      <h1>Replay {title}</h1>
      <p>Your practice vote is isolated and will not change the published election result.</p>
      {message && <p className="ballot-error" role="alert">{message}</p>}
      <button className="primary-action" onClick={() => void begin()} disabled={starting}>{starting ? "Opening ballot…" : "Start election replay"}</button>
      <Link href="/dashboard">Back to elections</Link>
    </section>
  );

  return <DigitalBallotForm
    raceId={raceId}
    raceTitle={title}
    jurisdiction={jurisdiction}
    candidates={candidates}
    submitEndpoint={`/api/practice/sessions/${sessionId}/vote`}
    statusEndpoint={`/api/practice/sessions/${sessionId}`}
    practiceMode
    publishedResult={publishedResult}
    onReplayAgain={() => void begin()}
  />;
}
