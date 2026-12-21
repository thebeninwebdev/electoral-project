import Link from "next/link";
import { Status, EmptyState } from "@/components/portal";
import { formatElectionTime, officeLabels } from "@/lib/elections/format";
type Event = {
  id: string;
  title: string;
  effectiveStatus: string;
  races: {
    id: string;
    title: string;
    office: string;
    effectiveStatus: string;
    hasVoted: boolean;
    isDemo?: boolean;
    endsAt: Date | string;
  }[];
};
export function VoterRaces({ events, demoVoter = false }: { events: Event[]; demoVoter?: boolean }) {
  return events.length ? (
    <div className="space-y-6">
      {events.map((event) => (
        <section key={event.id} className="portal-panel">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">{event.title}</h2>
            <Status value={event.effectiveStatus} />
          </div>
          <ul className="divide-y divide-slate-200">
            {event.races.map((race) => (
              <li
                key={race.id}
                className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="eyebrow">{officeLabels[race.office]}</p>
                  <h3 className="mt-2 font-semibold">{race.title}</h3>
                  <p className="mt-2 text-xs text-slate-600">
                    {race.effectiveStatus === "completed" ? "Voting closed" : `Closes ${formatElectionTime(race.endsAt)}`}
                  </p>
                </div>
                {race.effectiveStatus === "completed" && demoVoter && race.isDemo ? (
                  <Link className="portal-button" href={"/voter/practice/" + race.id}>Simulate voting</Link>
                ) : race.hasVoted ? (
                  <Link
                    href="/voter/participation"
                    className="text-sm font-semibold text-emerald-800"
                  >
                    Participation recorded
                  </Link>
                ) : race.effectiveStatus === "ongoing" ? (
                  <Link
                    className="portal-button"
                    href={"/voter/elections/" + race.id}
                  >
                    View ballot
                  </Link>
                ) : (
                  <Status value={race.effectiveStatus} />
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  ) : (
    <EmptyState title="No eligible races available">
      Eligible races appear when published and matched to your active electoral
      record. Completed fictional races can be replayed using a generated demo voter card.
    </EmptyState>
  );
}
