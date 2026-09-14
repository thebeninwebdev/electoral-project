import { connectMongoose } from "@/lib/db/mongoose";
import { AuditLog } from "@/models/audit-log";
import { formatElectionTime } from "@/lib/elections/format";
export const dynamic = "force-dynamic";
export default async function AuditPage() {
  await connectMongoose();
  const entries = await AuditLog()
    .find()
    .sort({ timestamp: -1 })
    .limit(200)
    .lean();
  return (
    <>
      <p className="eyebrow">Accountability</p>
      <h1 className="page-title">Administrative audit log</h1>
      <p className="mb-7 mt-3 text-slate-600">
        Latest 200 actions. Candidate choices are never included. Requested
        entries may need reconciliation after an interrupted operation.
      </p>
      <div className="space-y-3">
        {entries.map((entry) => (
          <article
            key={String(entry._id)}
            className="portal-panel grid gap-3 text-sm sm:grid-cols-2"
          >
            <div>
              <h2 className="font-semibold">{String(entry.action)}</h2>
              <p className="mt-2 break-all text-slate-600">
                {String(entry.entity)} / {String(entry.entityId)}
              </p>
              <p className="mt-2 break-all text-xs">
                Administrator: {String(entry.actorId)}
              </p>
            </div>
            <div>
              <p>{String(entry.outcome)}</p>
              <p className="mt-2 text-slate-600">
                {formatElectionTime(entry.timestamp)}
              </p>
            </div>
          </article>
        ))}
      </div>
      {!entries.length && (
        <p className="portal-panel">No administrative actions recorded yet.</p>
      )}
    </>
  );
}
