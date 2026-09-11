"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export type BallotCandidate = { id: string; fullName: string; partyId?: { name?: string; abbreviation?: string; color?: string }; runningMate?: { fullName: string; title: string } };

export function BallotForm({ raceId, candidates }: { raceId: string; candidates: BallotCandidate[] }) {
  const router = useRouter();
  const [candidateId, setCandidateId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!candidateId) return setError("Select a candidate before submitting your vote.");
    setSubmitting(true); setError("");
    const response = await fetch(`/api/voter/races/${raceId}/vote`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ candidateId }) });
    const result = await response.json();
    if (!response.ok) { setError(result.message ?? "Your vote could not be submitted."); setSubmitting(false); return; }
    router.push("/voter/elections"); router.refresh();
  }
  return <form onSubmit={submit} className="mt-6 space-y-4"><fieldset disabled={submitting}><legend className="mb-3 font-semibold">Select one candidate</legend><div className="space-y-3">{candidates.map((candidate) => <label key={candidate.id} className="flex cursor-pointer items-center gap-4 rounded-xl border border-slate-200 p-4 hover:border-emerald-400 has-checked:border-[#008753] has-checked:bg-emerald-50"><input type="radio" name="candidate" value={candidate.id} checked={candidateId === candidate.id} onChange={() => setCandidateId(candidate.id)} className="size-4 accent-[#008753]" /><span className="min-w-0"><span className="block font-semibold text-slate-900">{candidate.fullName}</span><span className="text-sm text-slate-500">{candidate.partyId?.name ?? "Independent"} {candidate.partyId?.abbreviation ? `(${candidate.partyId.abbreviation})` : ""}</span>{candidate.runningMate ? <span className="block text-xs text-slate-500">{candidate.runningMate.title}: {candidate.runningMate.fullName}</span> : null}</span></label>)}</div></fieldset>{error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}<p className="text-xs leading-5 text-slate-500">Participation is stored separately from the anonymous ballot. You may vote once in this race.</p><Button type="submit" disabled={submitting || !candidateId}>{submitting ? <><LoaderCircle className="size-4 animate-spin" />Submitting securely...</> : "Submit Vote"}</Button></form>;
}
