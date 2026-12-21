/**
 * Runs the exact maintenance commands against a new, isolated database that
 * already contains an old academic election and a synthetic ballot.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { loadEnvConfig } from "@next/env";
import { MongoClient, ObjectId } from "mongodb";
import { RETIRED_EVENT_SLUGS, RESEARCH_NAMESPACE, RESEARCH_EVENT_COUNT, RESEARCH_RACE_COUNT } from "../lib/elections/catalogue";

loadEnvConfig(process.cwd());
const uri = process.env.MONGODB_URI;
const dbName = "electoral_verify_import_" + randomUUID().replaceAll("-", "");

async function main() {
  if (!uri) throw new Error("MONGODB_URI is required for the isolated import verification.");
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  await client.connect();
  const db = client.db(dbName);
  try {
    const eventId = new ObjectId(), raceId = new ObjectId(), candidateId = new ObjectId();
    const start = new Date(Date.now() - 60000), end = new Date(Date.now() + 3600000);
    const legacy = { _id: eventId, slug: RETIRED_EVENT_SLUGS[0], title: "Legacy test election", category: "federal", status: "ongoing", isDemo: true, isPublished: true, electionDate: start, startTime: start, endTime: end, geographicScope: "Nigeria", electoralAuthority: "Academic test", updatedAt: start };
    const race = { _id: raceId, electionEventId: eventId, office: "PRESIDENT", title: "Legacy presidential race", geographicLevel: "national", scopeKey: "nigeria", startsAt: start, endsAt: end, status: "ongoing", isDemo: true, updatedAt: start };
    const ballot = { _id: new ObjectId(), raceId, candidateId, receipt: randomUUID(), submittedAt: start, expiresAt: end };
    await db.collection("election_events").insertOne(legacy);
    await db.collection("election_races").insertOne(race);
    await db.collection("anonymous_ballots").insertOne(ballot);
    function run(script: string, args: string[], expected = 0) {
      const result = spawnSync(process.execPath, ["--import", "tsx", script, ...args], {
        env: { ...process.env, MONGODB_DB: dbName, MONGODB_URI: uri, NODE_ENV: "test", RESEARCH_SEED_APPLY: "YES" },
        encoding: "utf8", timeout: 120000, maxBuffer: 2 * 1024 * 1024,
      });
      assert.equal(result.status, expected, result.stderr + result.stdout);
      return result.stdout;
    }
    const target = ["--into-existing-demo", "--database=" + dbName];
    const seed = "scripts/seed-national-research.ts";
    run(seed, ["--inspect", ...target]);
    assert.equal(await db.collection("election_events").countDocuments(), 1);
    run(seed, ["--apply", "--into-existing-demo", "--database=incorrect_database"], 1);
    assert.equal(await db.collection("election_events").countDocuments(), 1);
    run(seed, ["--apply", ...target]);
    assert.equal(await db.collection("election_events").countDocuments({ slug: { $regex: "^" + RESEARCH_NAMESPACE + "-" } }), RESEARCH_EVENT_COUNT);
    assert.equal(await db.collection("election_races").countDocuments(), RESEARCH_RACE_COUNT + 1);
    assert.equal(await db.collection("research_fictional_tallies").countDocuments(), RESEARCH_RACE_COUNT * 3);
    assert.deepEqual(await db.collection("election_events").findOne({ _id: eventId }), legacy);
    assert.deepEqual(await db.collection("election_races").findOne({ _id: raceId }), race);
    assert.deepEqual(await db.collection("anonymous_ballots").findOne({ _id: ballot._id }), ballot);
    const president = { slug: RESEARCH_NAMESPACE + "-presidential" };
    const before = await db.collection("election_events").findOne(president);
    run(seed, ["--apply", ...target]); // idempotent, including timestamps
    assert.deepEqual(await db.collection("election_events").findOne(president), before);
    assert.equal(await db.collection("research_fictional_tallies").countDocuments(), RESEARCH_RACE_COUNT * 3);
    const preview = JSON.parse(run("scripts/reconcile-election-catalogue.ts", []));
    assert.equal(preview.ready, true);
    assert.equal(preview.legacyEvents, 1);
    assert.equal(preview.completeResearchTallies, RESEARCH_RACE_COUNT);
    assert.deepEqual(await db.collection("election_events").findOne({ _id: eventId }), legacy);
    console.log("PASS: read-only inspection, wrong-target rejection, insert-only import alongside old ballots, idempotence and readiness preview.");
  } finally {
    // This name was generated specifically for the test and never points to the configured database.
    if (dbName.startsWith("electoral_verify_import_")) await db.dropDatabase();
    await client.close();
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
