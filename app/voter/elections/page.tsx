/* Previous catalogue retained in Git history; valid links now resolve to the canonical hub.
import { redirect } from "next/navigation";
import { AppShell } from "@/components/portal";
import { VoterRaces } from "@/components/elections/voter-races";
import { getVoterElectionDashboard } from "@/lib/elections/service";
export const dynamic = "force-dynamic";
export default async function ElectionsPage() {
  const data = await getVoterElectionDashboard();
  if (!data) redirect("/login");
  return (
    <AppShell>
      <p className="eyebrow">Your electoral participation</p>
      <h1 className="page-title">My elections</h1>
      <p className="mb-8 mt-4 text-slate-600">
        Your active record, verification status, and registered geography
        determine eligibility. Each race has its own ballot.
      </p>
      <VoterRaces events={data.events} demoVoter={data.voter.isDemo === true} />
    </AppShell>
  );
}
*/
export { default } from "./canonical-page";
