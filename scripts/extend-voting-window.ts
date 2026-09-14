import { loadEnvConfig } from "@next/env";
import { MongoClient } from "mongodb";
import { mkdirSync, writeFileSync } from "node:fs";
loadEnvConfig(process.cwd());
const apply = process.argv.includes("--apply");
const end = new Date("2026-12-31T23:59:59.999+01:00");
const now = new Date();
const client = new MongoClient(process.env.MONGODB_URI!, {
  serverSelectionTimeoutMS: 5000,
});
async function main() {
  await client.connect();
  try {
    const db = client.db(process.env.MONGODB_DB ?? "electoral_voting");
    const events = await db.collection("election_events").find().toArray();
    const races = await db.collection("election_races").find().toArray();
    if (!apply) {
      console.log(
        JSON.stringify({
          mode: "preview",
          events: events.length,
          races: races.length,
          closesAt: end.toISOString(),
        }),
      );
      return;
    }
    if (end <= now)
      throw new Error("The requested testing deadline is in the past.");
    mkdirSync("output", { recursive: true });
    writeFileSync(
      "output/voting-window-backup-" + Date.now() + ".json",
      JSON.stringify({ savedAt: now, events, races }, null, 2),
    );
    const audit = await db
      .collection("administrative_audit_log")
      .insertOne({
        actorId: "project-maintenance",
        action: "testing.window.extend.2026-12-31",
        entity: "election-window",
        entityId: "all-existing-events-and-races",
        outcome: "requested",
        timestamp: now,
      });
    for (const event of events) {
      const start =
        event.startTime && new Date(event.startTime) < now
          ? new Date(event.startTime)
          : new Date(now.getTime() - 60000);
      await db
        .collection("election_events")
        .updateOne(
          { _id: event._id },
          {
            $set: {
              startTime: start,
              electionDate: start,
              endTime: end,
              status: "ongoing",
              isPublished: true,
              timezone: "Africa/Lagos",
              updatedAt: now,
            },
          },
        );
    }
    for (const race of races) {
      const parent = events.find(
        (event) => String(event._id) === String(race.electionEventId),
      );
      if (!parent) continue;
      const parentStart =
        parent.startTime && new Date(parent.startTime) < now
          ? new Date(parent.startTime)
          : new Date(now.getTime() - 60000);
      const oldStart = new Date(race.startsAt);
      const start =
        Number.isFinite(oldStart.getTime()) &&
        oldStart < now &&
        oldStart >= parentStart
          ? oldStart
          : parentStart;
      await db
        .collection("election_races")
        .updateOne(
          { _id: race._id },
          {
            $set: {
              startsAt: start,
              endsAt: end,
              status: "ongoing",
              resultsPublishedAt: null,
              updatedAt: now,
            },
          },
        );
    }
    await db
      .collection("administrative_audit_log")
      .updateOne({ _id: audit.insertedId }, { $set: { outcome: "completed" } });
    const [openEvents, openRaces, ballots] = await Promise.all([
      db
        .collection("election_events")
        .countDocuments({ status: "ongoing", endTime: end }),
      db
        .collection("election_races")
        .countDocuments({ status: "ongoing", endsAt: end }),
      db.collection("anonymous_ballots").countDocuments(),
    ]);
    console.log(
      JSON.stringify({
        events: openEvents,
        races: openRaces,
        closesAt: end.toISOString(),
        display: "31 December 2026, 11:59:59 p.m. WAT",
        preservedBallots: ballots,
      }),
    );
  } finally {
    await client.close();
  }
}
main().catch((error) => {
  console.error(
    error instanceof Error ? error.message : "Window extension failed",
  );
  process.exitCode = 1;
});
