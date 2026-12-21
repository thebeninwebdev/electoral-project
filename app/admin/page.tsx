import Link from "next/link";
import { connectMongoose } from "@/lib/db/mongoose";
import {
  ElectionEvent,
  ElectionRace,
  Candidate,
} from "@/models/election-domain";
import { AuditLog } from "@/models/audit-log";
import { getVoterModel } from "@/models/voter";
import { eventStatus } from "@/lib/elections/lifecycle";
import { isLockedCatalogueEvent, isRetiredEvent } from "@/lib/elections/catalogue";
import { formatElectionTime } from "@/lib/elections/format";
export const dynamic = "force-dynamic";
export default async function AdminPage() {
  await connectMongoose();
  const [events, voters, activated, audit, races, candidates] =
    await Promise.all([
      ElectionEvent().find().lean(),
      (await getVoterModel()).countDocuments(),
      (await getVoterModel()).countDocuments({ authUserId: { $exists: true } }),
      AuditLog().find().sort({ timestamp: -1 }).limit(6).lean(),
      ElectionRace().find().lean(),
      Candidate().find({ isActive: true }).select("electionRaceId").lean(),
    ]);
  const editableEventIds = new Set(events.filter((event) => !isLockedCatalogueEvent(event)).map((event) => String(event._id)));
  const editableRaces = races.filter((race) => editableEventIds.has(String(race.electionEventId)));
  const empty = editableRaces.filter(
    (r) => !candidates.some((c) => String(c.electionRaceId) === String(r._id)),
  );
  return (
    <>
      <p className="eyebrow">Administration</p>
      <h1 className="page-title">Election operations</h1>
      <p className="mb-7 mt-3 text-slate-600">
        Configure races, maintain the register, and review publication
        readiness.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {["draft", "scheduled", "ongoing", "completed"].map((status) => (
          <div key={status} className="portal-panel">
            <p className="text-sm capitalize text-slate-600">
              {status === "scheduled" ? "Upcoming" : status} elections
            </p>
            <p className="mt-3 text-4xl font-semibold">
              {
                events.filter(
                  (e) =>
                    eventStatus(e) ===
                    status,
                ).length
              }
            </p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm text-slate-600">{events.filter(isRetiredEvent).length} archived test events (read only).</p>
      <div className="my-6 grid gap-5 md:grid-cols-2">
        <section className="portal-panel">
          <h2 className="text-xl font-semibold">Electoral register</h2>
          <p className="mt-4 text-3xl font-semibold">
            {activated}{" "}
            <span className="text-sm font-normal text-slate-600">
              activated / {voters} registered
            </span>
          </p>
          <Link
            className="mt-5 inline-block text-emerald-800"
            href="/admin/electoral-register"
          >
            Manage records
          </Link>
        </section>
        <section className="portal-panel">
          <h2 className="text-xl font-semibold">Configuration review</h2>
          <p className="mt-4 text-sm">
            {empty.length} races have no active candidates.
          </p>
          <p className="mt-2 text-sm">
            {editableRaces.filter((r) => !r.resultsPublishedAt).length} configurable races have
            unpublished results.
          </p>
          <Link
            className="mt-5 inline-block text-emerald-800"
            href="/admin/elections"
          >
            Review election configuration
          </Link>
        </section>
      </div>
      <section className="portal-panel">
        <h2 className="text-xl font-semibold">Recent administrative actions</h2>
        <ul className="mt-4 divide-y">
          {audit.map((item) => (
            <li
              key={String(item._id)}
              className="flex flex-wrap justify-between gap-3 py-3 text-sm"
            >
              <span>
                {String(item.action)} - {String(item.outcome)}
              </span>
              <span className="text-slate-600">
                {formatElectionTime(item.timestamp)}
              </span>
            </li>
          ))}
        </ul>
        {!audit.length && (
          <p className="mt-4 text-sm text-slate-600">
            No actions recorded since audit logging was introduced.
          </p>
        )}
        <Link
          className="mt-4 inline-block text-emerald-800"
          href="/admin/audit"
        >
          Full audit log
        </Link>
      </section>
    </>
  );
}
