import { loadEnvConfig } from "@next/env";
import { mkdirSync, writeFileSync } from "node:fs";
import { MongoClient, type ObjectId } from "mongodb";
import {
  RETIRED_EVENT_SLUGS, RESEARCH_NAMESPACE, RESEARCH_START, RESEARCH_END,
  RESEARCH_PUBLISHED, RESEARCH_EVENT_COUNT, RESEARCH_RACE_COUNT,
  hasCompleteResearchTallies,
} from "../lib/elections/catalogue";

loadEnvConfig(process.cwd());
const apply = process.argv.includes("--apply");
const confirmedDb = process.argv.find((arg) => arg.startsWith("--database="))?.slice("--database=".length);
const database = process.env.MONGODB_DB;
const uri = process.env.MONGODB_URI;

async function main() {
  if (!uri || !database) throw new Error("Explicit MONGODB_URI and MONGODB_DB are required.");
  if (apply && confirmedDb !== database) throw new Error("Apply requires --database=<exact MONGODB_DB>.");
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
  await client.connect();
  try {
    const db = client.db(database);
    const events = db.collection("election_events");
    const races = db.collection("election_races");
    const legacy = await events.find({ slug: { $in: [...RETIRED_EVENT_SLUGS] }, isDemo: true }).toArray();
    const research = await events.find({ slug: { $regex: "^" + RESEARCH_NAMESPACE + "-" }, isDemo: true }).toArray();
    const legacyIds = legacy.map((event) => event._id);
    const researchIds = research.map((event) => event._id);
    const legacyRaces = await races.find({ electionEventId: { $in: legacyIds } }).toArray();
    const researchRaces = await races.find({ electionEventId: { $in: researchIds }, isDemo: true }).toArray();
    const researchRaceIds = researchRaces.map((race) => race._id);
    const candidates = await db.collection<{ _id: ObjectId; electionRaceId: ObjectId }>("candidates").find({ electionRaceId: { $in: researchRaceIds } }).project<{ _id: ObjectId; electionRaceId: ObjectId }>({ _id: 1, electionRaceId: 1 }).toArray();
    const tallies = await db.collection<{ raceId: unknown; candidateId: unknown; votes: number; fixture: string }>("research_fictional_tallies")
      .find({ raceId: { $in: researchRaceIds }, fixture: RESEARCH_NAMESPACE }).toArray();
    const validCount = researchRaces.filter((race) => hasCompleteResearchTallies(
      candidates.filter((candidate) => String(candidate.electionRaceId) === String(race._id)),
      tallies.filter((tally) => String(tally.raceId) === String(race._id)),
    )).length;
    const ready = research.length === RESEARCH_EVENT_COUNT && researchRaces.length === RESEARCH_RACE_COUNT && validCount === RESEARCH_RACE_COUNT;
    console.log(JSON.stringify({
      mode: apply ? "apply" : "preview", database,
      legacyEvents: legacy.length, legacyRaces: legacyRaces.length,
      researchEvents: research.length, researchRaces: researchRaces.length,
      completeResearchTallies: validCount, ready,
      note: "No ballot, participation, voter, candidate or result-tally records will be deleted or rewritten.",
    }, null, 2));
    if (!apply) return;
    if (!ready) throw new Error("Research catalogue is missing or incomplete. Resolve the one-time seed before applying metadata changes.");

    // Store only election/race configuration before writing. Existing ballot
    // records, fixed tally rows and simulation sessions are never touched.
    const now = new Date();
    const start = new Date(RESEARCH_START), end = new Date(RESEARCH_END);
    mkdirSync("output", { recursive: true });
    const backup = "output/catalogue-reconciliation-" + now.getTime() + ".json";
    writeFileSync(backup, JSON.stringify({ database, savedAt: now, events: [...legacy, ...research], races: [...legacyRaces, ...researchRaces] }, null, 2), { flag: "wx", mode: 0o600 });
    const audit = await db.collection("administrative_audit_log").insertOne({
      actorId: "project-maintenance", action: "catalogue.retire-legacy-and-lock-research",
      entity: "election-catalogue", entityId: RESEARCH_NAMESPACE, outcome: "requested", timestamp: now,
    });
    // Scope every update to the reviewed documents. Idempotent if interrupted.
    await events.updateMany({ _id: { $in: legacyIds }, isDemo: true }, { $set: { isPublished: false, updatedAt: now } });
    await events.updateMany({ _id: { $in: legacyIds }, isDemo: true, status: { $in: ["scheduled", "ongoing"] } }, { $set: { status: "completed", updatedAt: now } });
    await races.updateMany({ _id: { $in: legacyRaces.map((race) => race._id) }, status: { $in: ["scheduled", "ongoing"] } }, { $set: { status: "completed", updatedAt: now } });
    await events.updateMany({ _id: { $in: researchIds }, isDemo: true }, {
      $set: { status: "completed", electionDate: start, startTime: start, endTime: end, isPublished: true, updatedAt: now },
    });
    await races.updateMany({ _id: { $in: researchRaceIds }, isDemo: true }, {
      $set: { status: "completed", startsAt: start, endsAt: end, resultsPublishedAt: new Date(RESEARCH_PUBLISHED), updatedAt: now },
    });
    await db.collection("administrative_audit_log").updateOne({ _id: audit.insertedId }, { $set: { outcome: "completed" } });
    console.log(JSON.stringify({ applied: true, backup, legacyEventsRetired: legacy.length, researchRacesLocked: researchRaces.length }, null, 2));
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Catalogue reconciliation failed.");
  process.exitCode = 1;
});
