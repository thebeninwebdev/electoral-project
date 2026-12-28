/**
 * Run after npm run build. Uses a new disposable database only; never hits
 * deployed endpoints or writes into the configured demo database.
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFile, spawn, type ChildProcess } from "node:child_process";
import { promisify } from "node:util";
import { loadEnvConfig } from "@next/env";
import { MongoClient, ObjectId } from "mongodb";
import { RETIRED_EVENT_SLUGS, RESEARCH_NAMESPACE, RESEARCH_END } from "../lib/elections/catalogue";
import { resultCutoff, RESULT_INTERVAL_MS } from "../lib/elections/result-window";
import { checkVoteRetry } from "../lib/elections/vote-retry";

loadEnvConfig(process.cwd());
const uri = process.env.MONGODB_URI;
const databaseName = "electoral_verify_catalogue_" + randomUUID().replaceAll("-", "");
const port = 3123;
const origin = "http://127.0.0.1:" + port;
let server: ChildProcess | undefined;

async function main() {
  if (!uri) throw new Error("MONGODB_URI is required for the isolated API test.");
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  await client.connect();
  const db = client.db(databaseName);
  try {
    const start = new Date(Date.now() - 3600000), end = new Date(Date.now() + 3600000);
    async function addEvent(slug: string) {
      const eventId = new ObjectId(), raceId = new ObjectId(), candidateIds = Array.from({ length: 3 }, () => new ObjectId());
      await db.collection("election_events").insertOne({
        _id: eventId, slug, title: slug, category: "federal", status: "ongoing",
        electionDate: start, startTime: start, endTime: end, timezone: "Africa/Lagos",
        electoralAuthority: "Academic verification", geographicScope: "Nigeria", isPublished: true, isDemo: true,
      });
      await db.collection("election_races").insertOne({
        _id: raceId, electionEventId: eventId, office: "PRESIDENT", title: slug, geographicLevel: "national",
        scopeKey: "nigeria", status: "ongoing", startsAt: start, endsAt: end,
        displayOrder: 1, isDemo: true, resultsPublishedAt: null,
      });
      for (const [index, candidateId] of candidateIds.entries()) {
        const partyId = new ObjectId();
        await db.collection("political_parties").insertOne({ _id: partyId, name: slug + " party " + index, abbreviation: partyId.toHexString(), color: "#166534", isActive: true, isDemo: true });
        await db.collection("candidates").insertOne({ _id: candidateId, electionRaceId: raceId, partyId, fullName: "Fictional candidate " + index, ballotPosition: index + 1, isActive: true, isDemo: true });
      }
      return { eventId, raceId, candidateIds };
    }
    const originals = await Promise.all(RETIRED_EVENT_SLUGS.map(addEvent));
    const legacy = originals[0];
    await db.collection("election_events").updateOne({ _id: legacy.eventId }, { $set: { isPublished: false, status: "completed" } });
    const hidden = await addEvent("verification-unpublished");
    await db.collection("election_events").updateOne({ _id: hidden.eventId }, { $set: { isPublished: false } });
    await db.collection("anonymous_ballots").insertOne({ raceId: legacy.raceId, candidateId: legacy.candidateIds[0], receipt: randomUUID(), submittedAt: start, expiresAt: end });
    const research = await addEvent(RESEARCH_NAMESPACE + "-presidential");
    const incomplete = await addEvent(RESEARCH_NAMESPACE + "-incomplete-verification");
    const normal = await addEvent("verification-new-election");
    const rows = research.candidateIds.map((candidateId, index) => ({ raceId: research.raceId, candidateId, votes: (index + 1) * 100, fixture: RESEARCH_NAMESPACE }));
    await db.collection("research_fictional_tallies").insertMany(rows);
    // Simulate a stale old live submission. It must never influence historical totals.
    await db.collection("anonymous_ballots").insertOne({ raceId: research.raceId, candidateId: research.candidateIds[0], receipt: randomUUID(), submittedAt: start, expiresAt: end });
    let logs = "";
    server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
      env: { ...process.env, MONGODB_DB: databaseName, BETTER_AUTH_URL: origin, BETTER_AUTH_SECRET: randomUUID() + randomUUID() },
      stdio: ["ignore", "pipe", "pipe"],
    });
    server.stdout?.on("data", (data) => { logs = (logs + data).slice(-3000); });
    server.stderr?.on("data", (data) => { logs = (logs + data).slice(-3000); });
    async function request(path: string, method = "GET", body?: unknown, cookie = "") {
      const response = await fetch(origin + path, { method, headers: { origin, "Content-Type": "application/json", ...(cookie ? { cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body), redirect: "manual" });
      return { status: response.status, data: await response.json().catch(() => null), cookie: response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ") };
    }
    let ready = false;
    for (let i = 0; i < 100; i++) {
      try { if ((await request("/api/elections")).status === 200) { ready = true; break; } } catch {}
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    assert(ready, "Verification server did not start: " + logs);
    // Confirm the server is connected to this randomly generated database
    // before issuing any test session or submitting a ballot.
    assert.equal((await request("/api/elections/" + research.eventId)).status, 200, "Refusing writes: server did not load the isolated fixture.");
    const issued = await request("/api/demo/voter-card", "POST", { state: "Edo", lga: "Oredo" });
    assert.equal(issued.status, 200);
    assert.ok(issued.cookie.includes("electoral_simulation="));
    const cookie = issued.cookie;
    const readStatus = (path: string, options: RequestInit) => fetch(origin + path, { ...options, headers: { cookie } });
    for (const path of ["/", "/elections", "/dashboard"]) {
      const page = await fetch(origin + path, { headers: { cookie }, redirect: "manual" });
      assert.equal(page.status, 200, path);
      const html = await page.text();
      assert.ok(html.includes("Voting closed"), path + " must display closed status");
      assert.ok(html.includes("Simulate voting"), path + " must offer a practice action");
      for (const slug of RETIRED_EVENT_SLUGS) assert.ok(html.includes(slug), path + " must display " + slug);
    }
    const dashboard = await request("/api/voter/eligible-races", "GET", undefined, cookie);
    assert.equal(dashboard.status, 200);
    const listed = dashboard.data.events.flatMap((event: { races: Array<{ id: string; effectiveStatus: string; endsAt: string }> }) => event.races);
    for (const original of originals) {
      assert.equal(listed.find((race: { id: string }) => race.id === String(original.raceId)).effectiveStatus, "completed");
      const detail = await request("/api/elections/" + original.eventId);
      assert.equal(detail.status, 200);
      assert.equal(detail.data.event.effectiveStatus, "completed");
    }
    assert.equal(listed.some((race: { id: string }) => race.id === String(hidden.raceId)), false);
    assert.equal((await request("/api/elections/" + hidden.eventId)).status, 404);
    const completed = await request("/api/elections?status=completed");
    assert.equal(completed.status, 200);
    for (const original of originals) assert.ok(completed.data.events.some((event: { id: string }) => event.id === String(original.eventId)));
    const open = await request("/api/elections?status=ongoing");
    for (const original of originals) assert.ok(!open.data.events.some((event: { id: string }) => event.id === String(original.eventId)));
    const historical = listed.find((race: { id: string }) => race.id === String(research.raceId));
    assert.equal(historical.effectiveStatus, "completed");
    assert.equal(historical.endsAt, new Date(RESEARCH_END).toISOString());
    assert.equal(listed.find((race: { id: string }) => race.id === String(normal.raceId)).effectiveStatus, "ongoing");
    const legacyBefore = await request("/api/races/" + legacy.raceId + "/results");
    assert.equal(legacyBefore.status, 200);
    assert.equal(legacyBefore.data.resultState, "provisional");
    assert.equal(legacyBefore.data.turnout, 1);
    const before = await request("/api/races/" + research.raceId + "/results");
    assert.equal(before.data.resultState, "published");
    assert.equal(before.data.resultSource, "fictional_fixture");
    assert.equal(before.data.turnout, 600);
    const missing = await request("/api/races/" + incomplete.raceId + "/results");
    assert.equal(missing.data.restricted, true);
    for (const entry of [...originals, research]) {
      assert.equal((await request("/api/voter/races/" + entry.raceId + "/vote", "POST", { candidateId: String(entry.candidateIds[0]) }, cookie)).status, 403);
    }
    const startReplay = (raceId: ObjectId, sessionCookie = cookie) => request("/api/practice/sessions", "POST", { raceId: String(raceId), idempotencyKey: randomUUID() }, sessionCookie);
    for (const original of originals) {
      const simulation = await startReplay(original.raceId);
      assert.equal(simulation.status, 200);
      const path = "/api/practice/sessions/" + simulation.data.sessionId;
      const ballot = { candidateId: String(original.candidateIds[1]) };
      assert.equal(await checkVoteRetry(path, true, readStatus), "unconfirmed");
      assert.equal((await request(path + "/vote", "POST", ballot, cookie)).status, 200);
      const sessionsBeforeRetry = await db.collection("practice_sessions").countDocuments();
      const ballotsBeforeRetry = await db.collection("practice_ballots").countDocuments();
      assert.equal(await checkVoteRetry(path, true, readStatus), "recorded");
      assert.equal(await checkVoteRetry(path, true, readStatus), "recorded");
      assert.equal(await db.collection("practice_sessions").countDocuments(), sessionsBeforeRetry);
      assert.equal(await db.collection("practice_ballots").countDocuments(), ballotsBeforeRetry);
      assert.equal((await request(path + "/vote", "POST", ballot, cookie)).status, 409);
      assert.equal((await request(path, "GET", undefined, cookie)).data.total, 1);
    }
    const repeat = await startReplay(legacy.raceId);
    assert.equal(repeat.status, 200);
    assert.equal((await request("/api/practice/sessions/" + repeat.data.sessionId, "GET", undefined, cookie)).data.total, 0);
    assert.equal(await checkVoteRetry("/api/practice/sessions/" + repeat.data.sessionId, true, readStatus), "unconfirmed");
    assert.deepEqual((await request("/api/races/" + legacy.raceId + "/results")).data, legacyBefore.data);
    const replay = await startReplay(research.raceId);
    assert.equal(replay.status, 200);
    const replayPath = "/api/practice/sessions/" + replay.data.sessionId;
    const voteBody = { candidateId: String(research.candidateIds[0]) };
    assert.equal((await request(replayPath + "/vote", "POST", voteBody, cookie)).status, 200);
    assert.equal((await request(replayPath + "/vote", "POST", voteBody, cookie)).status, 409);
    assert.equal((await request(replayPath, "GET", undefined, cookie)).data.total, 1);
    assert.equal((await request(replayPath, "GET")).status, 404);
    assert.equal((await startReplay(research.raceId)).status, 200);
    const after = await request("/api/races/" + research.raceId + "/results");
    assert.deepEqual(after.data, before.data);
    assert.equal(await db.collection("anonymous_ballots").countDocuments(), 2);
    assert.equal(await db.collection("practice_ballots").countDocuments(), originals.length + 1);
    const aggregate = await request("/api/elections/results");
    assert.equal(aggregate.status, 200);
    for (const original of originals) assert.equal(aggregate.data.events.find((event: { id: string }) => event.id === String(original.eventId)).effectiveStatus, "completed");
    assert.equal(aggregate.data.events.find((event: { id: string }) => event.id === String(legacy.eventId)).races[0].turnout, 1);
    const aggregatedResearch = aggregate.data.events.find((event: { id: string }) => event.id === String(research.eventId)).races[0];
    assert.equal(aggregatedResearch.turnout, 600);
    assert.equal(aggregatedResearch.resultSource, "fictional_fixture");
    if (process.env.VERIFY_DUPLICATE_VOTE_UI === "1") {
      const browserCheck = await promisify(execFile)(process.execPath, ["scripts/verify-digital-polling-station.mjs", "--duplicate-only"], {
        env: { ...process.env, DEMO_URL: origin },
        timeout: 180000,
      });
      console.log(browserCheck.stdout);
      assert.deepEqual((await request("/api/races/" + legacy.raceId + "/results")).data, legacyBefore.data);
      assert.deepEqual((await request("/api/races/" + research.raceId + "/results")).data, before.data);
      assert.equal(await db.collection("anonymous_ballots").countDocuments(), 2);
    }
    // Cast a genuine simulation ballot on the isolated, open race.
    const votePath = "/api/voter/races/" + normal.raceId + "/vote";
    const choice = { candidateId: String(normal.candidateIds[0]) };
    assert.equal((await request(votePath, "POST", choice, cookie)).status, 200);
    assert.equal((await request(votePath, "POST", choice, cookie)).status, 409);
    const ballot = await db.collection("anonymous_ballots").findOne({ raceId: normal.raceId });
    assert.ok(ballot);
    const racePath = "/api/races/" + normal.raceId + "/results";
    const publicResults = (await request("/api/elections/results")).data;
    const cutoff = new Date(publicResults.updatedAt);
    assert.equal(+cutoff, +resultCutoff(+cutoff));
    assert.ok(publicResults.nextUpdateInMs >= 0 && publicResults.nextUpdateInMs <= RESULT_INTERVAL_MS);
    const result = publicResults.events.find((event: { id: string }) => event.id === String(normal.eventId)).races[0];
    assert.equal(result.turnout, ballot.submittedAt < cutoff ? 1 : 0);
    assert.equal(result.candidates[0].votes, result.turnout);
    const single = (await request(racePath)).data;
    if (+resultCutoff() === +cutoff) assert.equal(single.turnout, result.turnout);
    const detail = (await request("/api/elections/" + normal.eventId)).data.event;
    for (const record of [detail, single.race]) {
      assert.ok(!("voteRevision" in record) && !("updatedAt" in record));
    }
    const home = await (await fetch(origin + "/")).text();
    assert.ok(home.includes("every 15 minutes") && home.includes("verification-new-election"));
    assert.ok(!home.includes("voteRevision"));
    // Closing and publishing in the current interval must not reveal pending votes.
    const publishedAt = new Date();
    await db.collection("election_events").updateOne({ _id: normal.eventId }, { $set: { status: "completed" } });
    await db.collection("election_races").updateOne({ _id: normal.raceId }, { $set: { resultsPublishedAt: publishedAt } });
    const closed = (await request(racePath)).data;
    if (+resultCutoff() === +cutoff && +publishedAt > +cutoff) {
      assert.equal(closed.resultState, "provisional");
      assert.equal(closed.turnout, result.turnout);
    }
    console.log("PASS: immediate ballot and duplicate check, quarter-hour public results, hidden vote metadata.");
    console.log("PASS: six original demo events visible and closed; live votes blocked; repeatable isolated practice ballots; original and research counts unchanged; ordinary lifecycle preserved.");
  } finally {
    server?.kill();
    if (databaseName.startsWith("electoral_verify_catalogue_")) await db.dropDatabase();
    await client.close();
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
