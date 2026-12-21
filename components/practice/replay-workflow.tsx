"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BallotForm, type BallotCandidate } from "@/components/elections/ballot-form";

type PracticeResult = {
  status: number;
  sessionId: string;
  total: number;
  candidates: { id: string; name: string; votes: number }[];
};

export function ReplayWorkflow({ raceId, title, candidates }: {
  raceId: string; title: string; candidates: BallotCandidate[];
}) {
  const [sessionId, setSessionId] = useState("");
  const [result, setResult] = useState<PracticeResult | null>(null);
  const [lastCandidateId, setLastCandidateId] = useState("");
  const [starting, setStarting] = useState(false);
  const [message, setMessage] = useState("");
  const key = "electoral-project:replay:" + raceId;

  const load = useCallback(async (id: string) => {
    try {
      const response = await fetch("/api/practice/sessions/" + id, { cache: "no-store" });
      if (!response.ok) return false;
      const body = (await response.json()) as PracticeResult;
      setSessionId(id);
      if (body.total > 0) setResult(body);
      return true;
    } catch { return false; }
  }, []);

  useEffect(() => {
    try {
      const stored = window.sessionStorage.getItem(key);
      if (!stored) return;
      const request = Promise.resolve().then(() => load(stored));
      void request.then((valid) => {
        if (!valid) window.sessionStorage.removeItem(key);
      });
    } catch {
      // Browser storage is optional; visitors may still start new sessions.
    }
  }, [key, load]);

  async function begin() {
    setStarting(true); setMessage("");
    try {
      const response = await fetch("/api/practice/sessions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raceId, idempotencyKey: crypto.randomUUID() }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "The replay could not be started.");
      setSessionId(body.sessionId);
      setResult(null); setLastCandidateId("");
      try { window.sessionStorage.setItem(key, body.sessionId); } catch {}
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not start replay.");
    } finally { setStarting(false); }
  }

  async function afterVote(candidateId: string) {
    setLastCandidateId(candidateId);
    if (!sessionId) return;
    const response = await fetch("/api/practice/sessions/" + sessionId, { cache: "no-store" });
    if (response.ok) setResult(await response.json());
  }

  async function attemptDuplicate() {
    if (!lastCandidateId || !sessionId) return;
    try {
      const response = await fetch("/api/practice/sessions/" + sessionId + "/vote", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId: lastCandidateId }),
      });
      const body = await response.json();
      setMessage(response.status === 409
        ? "Duplicate-vote check passed: the server rejected a second ballot for this practice session."
        : body.message || "Unexpected response. Inspect the practice session.");
    } catch { setMessage("Network error while checking duplicate-vote protection."); }
  }

  return (
    <section className="space-y-6">
      <div className="border-l-4 border-amber-500 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
        <strong>Replay only.</strong> This election closed in the fictional September 2026 scenario.
        The replay uses its candidates but records any practice choice in separate temporary
        collections. It cannot alter the election&apos;s published results.
      </div>
      <h2 className="text-xl font-semibold">{title}</h2>
      {message && <p role="status" className="rounded border border-slate-200 bg-white p-4 text-sm">{message}</p>}
      {!sessionId && !result && (
        <div className="portal-panel">
          <h3 className="text-lg font-semibold">Begin a practice election</h3>
          <p className="mt-2 text-sm leading-7 text-slate-600">
            Only the fictional candidates and electoral location are reused.
            Your replay starts a fresh, isolated voting session.
          </p>
          <button type="button" onClick={begin} disabled={starting} className="portal-button mt-5">
            {starting ? "Creating session..." : "Start election replay"}
          </button>
        </div>
      )}
      {sessionId && !result && (
        <BallotForm
          raceId={raceId} candidates={candidates}
          submitEndpoint={"/api/practice/sessions/" + sessionId + "/vote"}
          practiceMode onSuccess={afterVote}
        />
      )}
      {result && (
        <div className="portal-panel space-y-5">
          <h3 className="text-xl font-semibold">Your practice election tally</h3>
          <p className="text-sm text-slate-600">
            {result.total} practice ballot recorded in this isolated session.
            No public result was changed.
          </p>
          <div className="divide-y border-y">
            {result.candidates.map((candidate) => (
              <div key={candidate.id} className="flex justify-between gap-4 py-3 text-sm">
                <span>{candidate.name}</span>
                <strong>{candidate.votes} practice vote{candidate.votes === 1 ? "" : "s"}</strong>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            {lastCandidateId && (
              <button type="button" onClick={attemptDuplicate} className="portal-secondary text-emerald-950">
                Test duplicate-vote rejection
              </button>
            )}
            <button type="button" onClick={begin} disabled={starting} className="portal-button">
              Restart with a new session
            </button>
            <Link href="/voter/elections" className="portal-secondary text-emerald-950">
              Back to elections
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
