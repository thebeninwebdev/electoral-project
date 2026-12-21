import Link from "next/link";
import { redirect } from "next/navigation";
import { VotingShell } from "@/components/elections/voter-shell";
import { DigitalBallotForm } from "@/components/elections/digital-ballot-form";
import type { BallotCandidate } from "@/components/elections/ballot-form";
import { getRaceForVoter } from "@/lib/elections/service";

export default async function LiveBallotPage({ params }: { params: Promise<{ raceId: string }> }) {
  const { raceId } = await params;
  const result = await getRaceForVoter(raceId);
  if (!result.context) redirect("/voter-card");
  const jurisdiction = result.race ? result.race.localGovernmentArea || result.race.areaCouncil || result.race.state || "Federal Republic of Nigeria" : "";
  if (!result.race || !result.eligible || (!result.hasVoted && result.race.effectiveStatus !== "ongoing")) {
    const title = !result.race ? "Election unavailable" : result.hasVoted ? "Your vote is already recorded" : !result.eligible ? "This election is not available to you" : "Voting is not open";
    return <VotingShell title={result.race?.title || "Election"} jurisdiction={jurisdiction}><section className="workspace-unavailable"><p className="section-kicker">Ballot unavailable</p><h1>{title}</h1><p>The election server checks eligibility and voting status before opening a ballot.</p><Link className="primary-action" href="/dashboard">Return to elections</Link>{result.hasVoted && <Link href="/voter/participation">View participation record</Link>}</section></VotingShell>;
  }
  return (
    <VotingShell title={result.race.title} jurisdiction={jurisdiction}>
      <DigitalBallotForm raceId={raceId} raceTitle={result.race.title} jurisdiction={jurisdiction} candidates={result.candidates as BallotCandidate[]} initiallyRecorded={result.hasVoted} statusEndpoint={`/api/voter/races/${raceId}/status`} />
    </VotingShell>
  );
}
