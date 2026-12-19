"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
export type BallotCandidate = {
  id: string;
  fullName: string;
  photograph?: string;
  biography?: string;
  manifesto?: string;
  ballotPosition?: number;
  partyId?: { name?: string; abbreviation?: string };
  runningMate?: { fullName: string; title: string };
};
export function BallotForm({
  raceId,
  candidates,
  submitEndpoint,
  practiceMode = false,
  onSuccess,
}: {
  raceId: string;
  candidates: BallotCandidate[];
  submitEndpoint?: string;
  practiceMode?: boolean;
  onSuccess?: (candidateId: string) => void | Promise<void>;
}) {
  const [candidateId, setCandidateId] = useState("");
  const [step, setStep] = useState<"select" | "review" | "success">("select");
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const selected = candidates.find((c) => c.id === candidateId);
  const focusHeading = () =>
    requestAnimationFrame(() => heading.current?.focus());
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (step !== "review" || !confirmed || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch(submitEndpoint ?? ("/api/voter/races/" + raceId + "/vote"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(
          result.message ??
            "Submission could not be confirmed. Check your participation.",
        );
        return;
      }
      const successfulCandidateId = candidateId;
      setCandidateId("");
      setStep("success");
      if (onSuccess) await onSuccess(successfulCandidateId);
      focusHeading();
    } catch {
      setError(
        "The connection was interrupted. Check your participation before retrying; your ballot may have been received.",
      );
    } finally {
      setSubmitting(false);
    }
  }
  if (!candidates.length)
    return (
      <div className="portal-panel">
        <h2 className="font-semibold">No candidates available</h2>
        <p className="mt-2 text-sm">
          A ballot cannot be submitted until candidates are configured.
        </p>
        <Link
          href="/voter/elections"
          className="mt-4 inline-block text-emerald-800"
        >
          Back to my elections
        </Link>
      </div>
    );
  if (step === "success")
    return (
      <section className="py-8" aria-live="polite">
        <p className="eyebrow">Submission complete</p>
        <h2 ref={heading} tabIndex={-1} className="mt-3 text-2xl font-semibold">
          {practiceMode ? "Your practice ballot has been recorded." : "Your ballot has been received."}
        </h2>
        <p className="mt-4 leading-7 text-slate-600">
          {practiceMode
            ? "The ballot belongs only to this temporary replay. Published election results have not changed."
            : "Your participation in this race is recorded. Your candidate choice is not displayed in your participation history."}
        </p>
        {!practiceMode && <Link className="portal-button mt-6" href="/voter/elections">
          Back to my elections
        </Link>}
      </section>
    );
  return (
    <form onSubmit={submit} className="space-y-6">
      <ol
        aria-label="Ballot progress"
        className="flex flex-wrap gap-4 border-b pb-4 text-sm"
      >
        <li aria-current={step === "select" ? "step" : undefined}>
          1. Select candidate
        </li>
        <li aria-current={step === "review" ? "step" : undefined}>
          2. Review & confirm
        </li>
        <li>3. Confirmation</li>
      </ol>
      {step === "select" ? (
        <>
          <fieldset>
            <legend className="mb-4 text-lg font-semibold">
              Choose one candidate
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {candidates.map((candidate) => (
                <div
                  key={candidate.id}
                  className="flex flex-col rounded border border-slate-300 bg-white p-4"
                >
                  <label className="flex min-h-28 cursor-pointer items-start gap-3">
                    <input
                      type="radio"
                      name="candidate"
                      value={candidate.id}
                      checked={candidateId === candidate.id}
                      onChange={() => setCandidateId(candidate.id)}
                      className="mt-1 size-5 shrink-0 accent-emerald-700"
                    />
                    <span className="flex-1">
                      <span className="mb-2 block text-xs text-slate-500">
                        Ballot position {candidate.ballotPosition}
                      </span>
                      <span className="block font-semibold">
                        {candidate.fullName}
                      </span>
                      <span className="mt-1 block text-sm text-slate-600">
                        {candidate.partyId?.name ?? "Independent"}{" "}
                        {candidate.partyId?.abbreviation &&
                          "(" + candidate.partyId.abbreviation + ")"}
                      </span>
                    </span>
                    {candidate.photograph?.startsWith("/") &&
                    !candidate.photograph.startsWith("//") ? (
                      <Image
                        src={candidate.photograph}
                        alt=""
                        width={64}
                        height={80}
                        className="h-20 w-16 object-cover"
                      />
                    ) : null}
                  </label>
                  {candidate.runningMate && (
                    <p className="mt-3 text-sm text-slate-600">
                      {candidate.runningMate.title}:{" "}
                      {candidate.runningMate.fullName}
                    </p>
                  )}
                  {(candidate.biography || candidate.manifesto) && (
                    <details className="mt-4 border-t pt-3 text-sm">
                      <summary className="font-semibold">
                        Candidate information
                      </summary>
                      {candidate.biography && (
                        <p className="mt-3 whitespace-pre-line leading-6">
                          {candidate.biography}
                        </p>
                      )}
                      {candidate.manifesto && (
                        <>
                          <h3 className="mt-4 font-semibold">Manifesto</h3>
                          <p className="mt-2 whitespace-pre-line leading-6">
                            {candidate.manifesto}
                          </p>
                        </>
                      )}
                    </details>
                  )}
                </div>
              ))}
            </div>
          </fieldset>
          <Button
            type="button"
            disabled={!candidateId}
            onClick={() => {
              setStep("review");
              setConfirmed(false);
              focusHeading();
            }}
          >
            Review selection
          </Button>
        </>
      ) : (
        <section>
          <h2 ref={heading} tabIndex={-1} className="text-xl font-semibold">
            Review your selection
          </h2>
          <div className="portal-panel my-5">
            <p className="text-lg font-semibold">{selected?.fullName}</p>
            <p className="mt-2 text-sm">
              {selected?.partyId?.name ?? "Independent"}
            </p>
          </div>
          <p className="leading-7 text-slate-700">
            After successful submission, your choice cannot be changed within
            {practiceMode ? " this practice session." : " this election."} Confirm only when you are ready.
          </p>
          <label className="my-5 flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={confirmed}
              disabled={submitting}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-0.5 size-5 accent-emerald-700"
            />
            I have reviewed my selection and want to cast this ballot.
          </label>
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => {
                setStep("select");
                setError("");
              }}
            >
              Change selection
            </Button>
            <Button type="submit" disabled={!confirmed || submitting}>
              {submitting ? "Submitting..." : "Confirm & cast ballot"}
            </Button>
          </div>
        </section>
      )}
      {error && (
        <div
          role="alert"
          className="rounded border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {error}{" "}
          <Link className="underline" href="/voter/participation">
            Check participation
          </Link>
        </div>
      )}
      <p className="text-xs leading-6 text-slate-600">
        One ballot per race. Participation and ballot records are separate, but
        this prototype does not provide cryptographic anonymity.
      </p>
    </form>
  );
}
