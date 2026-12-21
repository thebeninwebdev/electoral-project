/* Previous dashboard retained in Git history; the canonical implementation is composed separately.
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell, EmptyState } from "@/components/portal";
import { VoterRaces } from "@/components/elections/voter-races";
import { getSimulationSession } from "@/lib/simulation/session";
import { getVoterElectionDashboard } from "@/lib/elections/service";
export const dynamic = "force-dynamic";
export default async function DashboardPage() {
  const session = await getSimulationSession();
  if (!session) redirect("/voter-card");
  const data = await getVoterElectionDashboard();
  if (!data)
    return (
      <AppShell>
        <EmptyState title="No linked voter record">
          Your account is signed in but has no linked electoral record. Contact
          the project administrator.
        </EmptyState>
      </AppShell>
    );
  const races = data.events.flatMap((e) => e.races);
  const open = data.events
    .map((e) => ({
      ...e,
      races: e.races.filter(
        (r) => r.effectiveStatus === "ongoing" && !r.hasVoted,
      ),
    }))
    .filter((e) => e.races.length);
  const replays = data.voter.isDemo ? data.events
    .map((e) => ({
      ...e,
      races: e.races.filter((r) => r.effectiveStatus === "completed" && r.isDemo),
    }))
    .filter((e) => e.races.length) : [];
  return (
    <AppShell>
      <p className="eyebrow">Voter overview</p>
      <h1 className="page-title">Welcome to your simulation.</h1>
      <p className="mt-3 leading-7 text-slate-600">
        Review your electoral details and find the races you can vote in now.
      </p>
      <div className="my-8 grid gap-4 sm:grid-cols-3">
        {[
          [
            "Available now",
            races.filter((r) => r.effectiveStatus === "ongoing" && !r.hasVoted)
              .length,
          ],
          ["Participation records", races.filter((r) => r.hasVoted).length],
          [
            "Upcoming races",
            races.filter((r) => r.effectiveStatus === "scheduled").length,
          ],
        ].map(([label, value]) => (
          <div key={label} className="portal-panel">
            <p className="text-sm text-slate-600">{label}</p>
            <p className="mt-3 text-4xl font-semibold tabular-nums">{value}</p>
          </div>
        ))}
      </div>
      <div className="portal-panel mb-8 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="eyebrow">Simulation status</p>
          <p className="mt-2">
            {data.voter.registrationStatus === "verified"
              ? "Account activated"
              : "Verification incomplete"}{" "}
            - {data.voter.status}
          </p>
          {data.voter.isEligible === false && (
            <p className="mt-2 text-sm text-amber-800">
              This record is not currently eligible to vote.
            </p>
          )}
        </div>
        <div>
          <p className="eyebrow">Registered location</p>
          <p className="mt-2">
            {data.voter.areaCouncil || data.voter.lga}, {data.voter.state}
          </p>
          <Link
            href="/voter/profile"
            className="mt-2 inline-block text-sm text-emerald-800 underline"
          >
            Review electoral details
          </Link>
        </div>
      </div>
      <h2 className="mb-5 text-2xl font-semibold">Ready for your ballot</h2>
      {open.length > 0 ? <VoterRaces events={open} demoVoter={data.voter.isDemo === true} /> : (
        <p className="portal-panel text-sm text-slate-600">There are no open elections at the moment. Completed fictional elections remain available for practice replay below.</p>
      )}
      {replays.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-5 text-2xl font-semibold">Practice completed elections</h2>
          <VoterRaces events={replays} demoVoter />
        </section>
      )}
      <p className="mt-4 text-sm text-slate-600">If all elections have closed, open <strong>All my elections</strong> to replay a completed fictional election.</p>
      <Link
        href="/voter/elections"
        className="mt-6 inline-block font-semibold text-emerald-800"
      >
        All my elections
      </Link>
    </AppShell>
  );
}
*/
export { default } from "./digital-polling-page";
