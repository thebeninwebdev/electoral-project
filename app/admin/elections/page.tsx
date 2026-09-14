import { ElectionManager } from "@/components/admin/election-manager";
import { connectMongoose } from "@/lib/db/mongoose";
import {
  Candidate,
  ElectionEvent,
  ElectionRace,
  PoliticalParty,
} from "@/models/election-domain";
export const dynamic = "force-dynamic";
export default async function AdminElectionsPage() {
  await connectMongoose();
  const [events, races, parties, candidates] = await Promise.all([
    ElectionEvent().find().sort({ startTime: -1 }).lean(),
    ElectionRace().find().sort({ title: 1 }).lean(),
    PoliticalParty().find().sort({ abbreviation: 1 }).lean(),
    Candidate().find().lean(),
  ]);
  const list = (items: Array<Record<string, unknown>>) =>
    JSON.parse(
      JSON.stringify(
        items.map((item) => ({
          ...item,
          id: String(item._id),
          eventId: item.electionEventId
            ? String(item.electionEventId)
            : undefined,
        })),
      ),
    );
  return (
    <>
      <p className="eyebrow">Election configuration</p>
      <h1 className="page-title">Events, races & candidates</h1>
      <p className="mb-7 mt-3 text-slate-600">
        Create an event, add its geographic races, then configure candidates.
        All displayed times use Africa/Lagos (WAT).
      </p>
      <ElectionManager
        events={list(events)}
        races={list(races)}
        parties={list(parties)}
        candidates={list(candidates)}
      />
    </>
  );
}
