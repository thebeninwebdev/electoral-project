import { redirect } from "next/navigation";
import { ElectionHub, type HubRace } from "@/components/elections/election-hub";
import { VoterShell } from "@/components/elections/voter-shell";
import { getSimulationSession } from "@/lib/simulation/session";
import { getVoterElectionDashboard } from "@/lib/elections/service";

export default async function DigitalPollingPage() {
  const session = await getSimulationSession();
  if (!session) redirect("/voter-card");
  const data = await getVoterElectionDashboard();
  if (!data) redirect("/voter-card");
  const races = data.events.flatMap((event) => event.races).map((race) => ({
    ...race,
    startsAt: new Date(race.startsAt).toISOString(),
    endsAt: new Date(race.endsAt).toISOString(),
    resultsPublishedAt: race.resultsPublishedAt ? new Date(race.resultsPublishedAt).toISOString() : null,
  })) as HubRace[];
  const jurisdiction = [data.voter.areaCouncil || data.voter.lga, data.voter.state].filter(Boolean).join(", ");
  return (
    <VoterShell voterLabel={data.voter.firstName || "Voter"}>
      <div className="hub-intro">
        <p className="hub-intro__kicker">Digital polling station</p>
        <h1>Your elections</h1>
        <p>Choose an election to vote or simulate voting. Practice ballots never change the original results.</p>
        <span>{jurisdiction}</span>
      </div>
      <ElectionHub races={races} demoVoter={data.voter.isDemo === true} />
    </VoterShell>
  );
}
