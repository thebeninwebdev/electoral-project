import { Schema, model, models, type Model, type Types } from "mongoose";
import { AnonymousBallot } from "@/models/race-vote";
import { RESULT_INTERVAL_MS } from "./result-window";

type Tally = { candidateId: Types.ObjectId; votes: number };
type Snapshot = { _id: string; raceId: Types.ObjectId; tallies: Tally[]; expiresAt: Date };

const snapshotSchema = new Schema<Snapshot>({
  _id: String,
  raceId: Schema.Types.ObjectId,
  tallies: [{ _id: false, candidateId: Schema.Types.ObjectId, votes: Number }],
  expiresAt: { type: Date, expires: 0 },
}, { collection: "public_result_snapshots", versionKey: false });

// Freeze even zero counts. Late commits and TTL removal of temporary ballots
// must not alter a result already shown in this interval on any server.
export async function publicTallies(raceIds: Types.ObjectId[], cutoff: Date) {
  const counts = new Map<string, number>();
  if (!raceIds.length) return counts;
  const snapshots: Model<Snapshot> = (models.PublicResultSnapshot as Model<Snapshot> | undefined)
    ?? model<Snapshot>("PublicResultSnapshot", snapshotSchema);
  const key = (raceId: Types.ObjectId) => cutoff.getTime() + ":" + raceId;
  const read = (ids: Types.ObjectId[]) => snapshots.find({ _id: { $in: ids.map(key) } }).lean();
  const stored = await read(raceIds);
  const existing = new Set(stored.map((row) => row._id));
  const missing = raceIds.filter((raceId) => !existing.has(key(raceId)));

  if (missing.length) {
    const rows = await AnonymousBallot().aggregate<{ _id: Types.ObjectId; tallies: Tally[] }>([
      { $match: {
        raceId: { $in: missing },
        submittedAt: { $lt: cutoff },
        $or: [{ expiresAt: null }, { expiresAt: { $gt: cutoff } }],
      } },
      { $group: { _id: { race: "$raceId", candidate: "$candidateId" }, votes: { $sum: 1 } } },
      { $group: { _id: "$_id.race", tallies: { $push: { candidateId: "$_id.candidate", votes: "$votes" } } } },
    ]);
    const byRace = new Map(rows.map((row) => [String(row._id), row.tallies]));
    const expiresAt = new Date(cutoff.getTime() + RESULT_INTERVAL_MS);
    await snapshots.bulkWrite(missing.map((raceId) => ({
      updateOne: {
        filter: { _id: key(raceId) },
        update: { $setOnInsert: { raceId, expiresAt, tallies: byRace.get(String(raceId)) ?? [] } },
        upsert: true,
      },
    })));
    // A concurrent request may have won the upsert. Always use the stored value.
    stored.push(...await read(missing));
  }

  if (stored.length !== raceIds.length) throw new Error("Incomplete public tally snapshot.");
  for (const { raceId, tallies } of stored) {
    for (const { candidateId, votes } of tallies) counts.set(raceId + ":" + candidateId, votes);
  }
  return counts;
}
