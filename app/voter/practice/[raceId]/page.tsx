/* Previous replay page retained in Git history; the shared workspace is composed separately.
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell, EmptyState } from "@/components/portal";
import { ReplayWorkflow } from "@/components/practice/replay-workflow";
import { getRaceForVoter } from "@/lib/elections/service";
import type { BallotCandidate } from "@/components/elections/ballot-form";

export const dynamic = "force-dynamic";
export default async function PracticePage({ params }: { params: Promise<{ raceId: string }> }) {
  const { raceId } = await params;
  const data = await getRaceForVoter(raceId);
  if (!data.context) redirect("/login");
  if (!data.context.voter.isDemo) return (
    <AppShell><EmptyState title="Demo voter account required">
      Practice replays are available to accounts generated from fictional voter cards.
      <Link href="/voter-card" className="ml-1 text-emerald-800 underline">Create a demo voter card</Link>.
    </EmptyState></AppShell>
  );
  if (!data.race || !data.race.isDemo || !data.eligible || data.race.effectiveStatus !== "completed")
    return <AppShell><EmptyState title="Election replay unavailable">
      The election must be a completed fictional race for which your voter record is eligible.
      <Link href="/voter/elections" className="ml-1 text-emerald-800 underline">Browse my elections</Link>.
    </EmptyState></AppShell>;
  return (
    <AppShell>
      <p className="eyebrow">Academic simulation · Historical election replay</p>
      <h1 className="page-title">Practice the voting process</h1>
      <p className="mt-3 mb-8 max-w-3xl text-slate-600">
        One verified demo voter account, one isolated practice ballot per session, and
        the same fictional candidates shown in the election catalogue.
      </p>
      <ReplayWorkflow raceId={raceId} title={data.race.title} candidates={data.candidates as BallotCandidate[]} />
    </AppShell>
  );
}
*/
export { default } from "./replay-ballot-page";
