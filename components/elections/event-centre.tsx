import Link from "next/link";
import { Status, EmptyState } from "@/components/portal";
import { isLegacyDemoEvent } from "@/lib/elections/catalogue";
import { formatElectionTime } from "@/lib/elections/format";
export type PublicEvent = {
  id: string;
  slug?: string;
  title: string;
  description?: string;
  category: string;
  geographicScope: string;
  effectiveStatus: string;
  startTime: Date | string;
  endTime: Date | string;
  isDemo?: boolean;
  races: { id: string; resultsPublished: boolean }[];
};
export function EventCentre({ events }: { events: PublicEvent[] }) {
  if (!events.length)
    return (
      <EmptyState title="No elections to display">
        No elections match this view.
      </EmptyState>
    );
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {events.map((event) => (
        <article key={event.id} className="portal-panel flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="eyebrow">{event.category}</span>
            <Status value={event.effectiveStatus} />
          </div>
          <h3 className="mt-5 text-xl font-semibold">
            <Link href={"/elections/" + event.id}>{event.title}</Link>
          </h3>
          <p className="mt-2 text-sm text-slate-600">
            {event.geographicScope} - {event.races.length} races
          </p>
          {event.isDemo && (
            <p className="mt-3 text-xs font-semibold text-amber-800">
              Demonstration election
            </p>
          )}
          {isLegacyDemoEvent(event) ? (
            <p className="my-5 border-y border-slate-200 py-4 text-sm text-slate-600">Available for voting simulation</p>
          ) : <dl className="my-5 space-y-3 border-y border-slate-200 py-4 text-sm">
            <div>
              <dt className="text-slate-500">Opens</dt>
              <dd className="mt-1">{formatElectionTime(event.startTime)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Closes</dt>
              <dd className="mt-1">{formatElectionTime(event.endTime)}</dd>
            </div>
          </dl>}
          <p className="mb-4 text-xs text-slate-600">
            {event.races.some((r) => r.resultsPublished)
              ? "Published results available"
              : event.effectiveStatus === "ongoing" ? "Provisional counts update every 15 minutes" : "View election counts and status"}
          </p>
          {event.isDemo && event.effectiveStatus === "completed" && (
            <Link href="/dashboard" className="portal-button mb-4 inline-flex">Simulate voting</Link>
          )}
          <Link
            href={"/elections/" + event.id}
            className="mt-auto font-semibold text-emerald-800"
          >
            View election
          </Link>
        </article>
      ))}
    </div>
  );
}
