/* Previous ballot page retained in Git history; the shared workspace is composed separately.
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell, EmptyState } from "@/components/portal";
import {
  BallotForm,
  type BallotCandidate,
} from "@/components/elections/ballot-form";
import { getRaceForVoter } from "@/lib/elections/service";
import { formatElectionTime } from "@/lib/elections/format";
export const dynamic = "force-dynamic";
export default async function RacePage({
  params,
}: {
  params: Promise<{ raceId: string }>;
}) {
  const { raceId } = await params;
  const result = await getRaceForVoter(raceId);
  if (!result.context) redirect("/login");
  const message = !result.race
    ? ["Race unavailable", "The requested race is not available."]
    : !result.eligible
      ? [
          "Not eligible for this race",
          "This race does not match your active, verified electoral record.",
        ]
      : result.hasVoted
        ? [
            "Participation already recorded",
            "Check participation for confirmation or a pending submission.",
          ]
        : result.race.effectiveStatus !== "ongoing"
          ? [
              "Voting is not open",
              "Voting is outside the election or race window, or has been closed.",
            ]
          : null;
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl">
        <Link className="text-sm text-emerald-800" href="/voter/elections">
          Back to My elections
        </Link>
        {message ? (
          <div className="mt-6">
            <EmptyState title={message[0]}>
              {message[1]}{" "}
              <Link className="underline" href="/voter/participation">
                View participation
              </Link>
            </EmptyState>
          </div>
        ) : (
          <>
            <p className="eyebrow mt-7">Eligibility confirmed</p>
            <h1 className="page-title">{result.race!.title}</h1>
            <p className="mb-8 mt-3 text-sm text-slate-600">
              Closes {formatElectionTime(result.race!.endsAt)}
            </p>
            <BallotForm
              raceId={raceId}
              candidates={result.candidates as unknown as BallotCandidate[]}
            />
          </>
        )}
      </div>
    </AppShell>
  );
}
*/
export { default } from "./live-ballot-page";
