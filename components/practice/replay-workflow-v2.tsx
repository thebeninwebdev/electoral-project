"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DigitalBallotForm, type PublishedResult } from "@/components/elections/digital-ballot-form";
import type { BallotCandidate } from "@/components/elections/ballot-form";

type SessionState = { status: number; sessionId: string; total: number; expiresAt: string };

async function loadSession(id: string): Promise<SessionState | null> {
  const response = await fetch(`/api/practice/sessions/${id}`, { cache: "no-store" });
  return response.ok ? await response.json() as SessionState : null;
}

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

  useEffect(() => {
    let active = true;
    const stored = sessionStorage.getItem(key);
    if (!stored) {
      queueMicrotask(() => { if (active) setLoading(false); });
      return () => { active = false; };
    }
    // Restoring an external session is the synchronization this effect owns.
    void loadSession(stored).then((body) => {
      if (!active) return;
      if (body) {
        setSessionId(stored);
        setCompleted(body.total > 0);
      } else {
        sessionStorage.removeItem(key);
      }
      setLoading(false);
    }).catch(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [key]);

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
    key={sessionId}
    raceId={raceId}
    raceTitle={title}
    jurisdiction={jurisdiction}
    candidates={candidates}
    submitEndpoint={`/api/practice/sessions/${sessionId}/vote`}
    statusEndpoint={`/api/practice/sessions/${sessionId}`}
    practiceMode
    publishedResult={publishedResult}
    initiallyRecorded={completed}
    replayStarting={starting}
    replayError={message}
    onReplayAgain={() => void begin()}
  />;
}
