import Link from "next/link";
import { redirect } from "next/navigation";
import { VotingShell } from "@/components/elections/voter-shell";
import { ReplayWorkflowV2 } from "@/components/practice/replay-workflow-v2";
import type { BallotCandidate } from "@/components/elections/ballot-form";
import { getRaceForVoter, getRaceResults } from "@/lib/elections/service";

export default async function ReplayBallotPage({ params }: { params: Promise<{ raceId: string }> }) {
  const { raceId } = await params;
  const data = await getRaceForVoter(raceId);
  if (!data.context) redirect("/voter-card");
  const jurisdiction = data.race ? data.race.localGovernmentArea || data.race.areaCouncil || data.race.state || "Federal Republic of Nigeria" : "";
  if (!data.context.voter.isDemo || !data.race?.isDemo || !data.eligible || data.race.effectiveStatus !== "completed") {
    return <VotingShell title={data.race?.title || "Election replay"} jurisdiction={jurisdiction} practiceMode><section className="workspace-unavailable"><p className="section-kicker">Replay unavailable</p><h1>This election cannot be replayed.</h1><p>Only completed fictional elections matched to this simulation voter are replayable.</p><Link className="primary-action" href="/dashboard">Return to elections</Link></section></VotingShell>;
  }
  const result = await getRaceResults(raceId).catch(() => null);
  const publishedResult = result && !("restricted" in result) ? {
    available: result.resultsPublished === true,
    total: result.turnout,
    candidates: result.candidates.map((candidate) => ({ id: candidate.id, name: candidate.fullName, party: candidate.partyId?.abbreviation || candidate.partyId?.name, votes: candidate.votes })),
  } : { available: false, total: 0, candidates: [] };
  return (
    <VotingShell title={data.race.title} jurisdiction={jurisdiction} practiceMode>
      <ReplayWorkflowV2 raceId={raceId} title={data.race.title} jurisdiction={jurisdiction} candidates={data.candidates as BallotCandidate[]} publishedResult={publishedResult} />
    </VotingShell>
  );
}
