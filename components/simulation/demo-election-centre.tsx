import Link from "next/link";
import {
  SAMPLE_CANDIDATES,
  SAMPLE_TOTAL,
  type DemoElection,
  type DemoElectionStatus,
} from "@/lib/simulation/demo-data";

const statusLabel: Record<DemoElectionStatus, string> = {
  ongoing: "Open example",
  scheduled: "Upcoming example",
  completed: "Completed example",
};

const statusStyle: Record<DemoElectionStatus, string> = {
  ongoing: "bg-emerald-50 text-emerald-800",
  scheduled: "bg-blue-50 text-blue-800",
  completed: "bg-slate-100 text-slate-700",
};

function formatTime(value: string) {
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
    timeZoneName: "short",
  }).format(new Date(value));
}

export function DemoElectionCentre({
  elections,
}: {
  elections: DemoElection[];
}) {
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Permanent learning scenarios</p>
          <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">
            Explore an election from start to finish
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
            These three examples always illustrate open, upcoming and completed
            elections. Their dates roll forward with the visit. They are
            fictional teaching data, not real events or live database records.
          </p>
        </div>
        <Link href="/simulation" className="portal-button">
          Cast a practice vote
        </Link>
      </div>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {elections.map((event) => (
          <article key={event.id} className="portal-panel flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="eyebrow">Simulation · fictional</span>
              <span className={"status-badge " + statusStyle[event.effectiveStatus]}>
                {statusLabel[event.effectiveStatus]}
              </span>
            </div>
            <h3 className="mt-4 text-xl font-semibold">{event.title}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {event.description}
            </p>
            <dl className="my-5 space-y-3 border-y border-slate-200 py-4 text-sm">
              <div>
                <dt className="text-slate-500">Illustrative opening</dt>
                <dd className="mt-1">{formatTime(event.startTime)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Illustrative closing</dt>
                <dd className="mt-1">{formatTime(event.endTime)}</dd>
              </div>
            </dl>
            <Link
              href="/simulation"
              className="mt-auto font-semibold text-emerald-800 underline-offset-4 hover:underline"
            >
              Explore the educational simulator
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}

export function DemoElectionResults() {
  return (
    <section aria-labelledby="example-results" className="portal-panel">
      <p className="eyebrow">Fixed fictional sample · completed example</p>
      <h2 id="example-results" className="mt-2 text-2xl font-semibold">
        Example election results
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
        All {SAMPLE_TOTAL} votes below are fabricated to demonstrate how a
        completed tally can be displayed. They are not recorded ballots, real
        Nigerian election results or a live feed. Your practice vote is kept
        separately in your browser tab.
      </p>
      <div className="mt-7 space-y-5">
        {SAMPLE_CANDIDATES.map((candidate) => {
          const percentage = (candidate.votes / SAMPLE_TOTAL) * 100;
          return (
            <div key={candidate.id}>
              <div className="flex flex-wrap justify-between gap-2 text-sm">
                <span className="font-semibold">
                  {candidate.name} · {candidate.party}
                </span>
                <span className="tabular-nums">
                  {candidate.votes} votes · {percentage.toFixed(1)}%
                </span>
              </div>
              <div className="mt-2 h-3 overflow-hidden rounded bg-slate-100" aria-hidden="true">
                <div
                  className="h-full rounded bg-emerald-700"
                  style={{ width: percentage + "%" }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <Link href="/simulation" className="mt-7 inline-block font-semibold text-emerald-800 hover:underline">
        Try casting a practice ballot
      </Link>
    </section>
  );
}
