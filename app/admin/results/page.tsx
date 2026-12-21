import { connectMongoose } from "@/lib/db/mongoose";
import { ElectionEvent, ElectionRace } from "@/models/election-domain";
import { isLockedCatalogueEvent, isRetiredEvent } from "@/lib/elections/catalogue";
import { canPublishResults, raceStatus } from "@/lib/elections/lifecycle";
import { PublishButton } from "@/components/admin/publish-button";
import { Status } from "@/components/portal";
export const dynamic = "force-dynamic";
export default async function ResultsAdmin() {
  await connectMongoose();
  const [events, races] = await Promise.all([
    ElectionEvent().find().lean(),
    ElectionRace().find().sort({ title: 1 }).lean(),
  ]);
  return (
    <>
      <p className="eyebrow">Controlled release</p>
      <h1 className="page-title">Result publication</h1>
      <p className="mb-7 mt-3 max-w-3xl leading-7 text-slate-600">
        Closing voting does not publish candidate totals. Publish each race
        after reviewing configuration and resolving pending submissions. Both
        the race and its election must be complete.
      </p>
      <div className="space-y-4">
        {races.map((race) => {
          const event = events.find(
            (e) => String(e._id) === String(race.electionEventId),
          );
          return (
            <article
              className="portal-panel flex flex-wrap items-center justify-between gap-5"
              key={String(race._id)}
            >
              <div>
                <p className="text-sm text-slate-600">
                  {event?.title ?? "Missing election"}
                </p>
                <h2 className="my-2 font-semibold">{race.title}</h2>
                <Status value={event ? raceStatus(race, event) : "draft"} />
              </div>
              {event && isLockedCatalogueEvent(event) ? (
                <span className="text-sm font-semibold text-slate-600">
                  {isRetiredEvent(event) ? "Archived · read only" : "Fixed research results · read only"}
                </span>
              ) : race.resultsPublishedAt ? (
                <span className="text-sm font-semibold text-emerald-800">
                  Published
                </span>
              ) : (
                <PublishButton
                  raceId={String(race._id)}
                  disabled={!event || !canPublishResults(race, event)}
                />
              )}
            </article>
          );
        })}
      </div>
      {!races.length && (
        <p className="portal-panel">Create races before publishing results.</p>
      )}
    </>
  );
}
