import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { loadEnvConfig } from "@next/env";
import { MongoClient, ObjectId } from "mongodb";
import { resultCutoff } from "../lib/elections/result-window";
import { betterAuth } from "better-auth/minimal";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { admin } from "better-auth/plugins";
loadEnvConfig(process.cwd());
const databaseName = "electoral_verify_" + Date.now();
const origin = "http://localhost:3101";
const password = "Verify-" + randomUUID();
const client = new MongoClient(process.env.MONGODB_URI!, {
  serverSelectionTimeoutMS: 30000,
});
let server: ReturnType<typeof spawn> | undefined;
async function request(
  path: string,
  method = "GET",
  body?: unknown,
  cookie = "",
) {
  const response = await fetch(origin + path, {
    method,
    headers: {
      origin,
      "Content-Type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "manual",
  });
  const data = await response.json().catch(() => null);
  return {
    status: response.status,
    data,
    cookie: response.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; "),
  };
}
async function main() {
  await client.connect();
  const db = client.db(databaseName);
  try {
    const auth = betterAuth({
      baseURL: origin,
      secret: process.env.BETTER_AUTH_SECRET,
      database: mongodbAdapter(db, { client, transaction: false }),
      emailAndPassword: { enabled: true },
      user: { modelName: "users" },
      session: { modelName: "sessions" },
      account: { modelName: "accounts" },
      verification: { modelName: "verifications" },
      plugins: [admin()],
    });
    await auth.api.createUser({
      body: {
        name: "Verification administrator",
        email: "admin@example.test",
        password,
        role: "admin",
      },
    });
    server = spawn(
      process.execPath,
      ["node_modules/next/dist/bin/next", "start", "--port", "3101"],
      {
        env: {
          ...process.env,
          MONGODB_DB: databaseName,
          BETTER_AUTH_URL: origin,
        },
        windowsHide: true,
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    let serverOutput = "";
    server.stdout?.on("data", (data) => {
      serverOutput = (serverOutput + String(data)).slice(-4000);
    });
    server.stderr?.on("data", (data) => {
      serverOutput = (serverOutput + String(data)).slice(-4000);
    });
    let ready = false;
    for (let i = 0; i < 90; i++) {
      try {
        const response = await fetch(origin + "/api/elections");
        if (response.ok) {
          ready = true;
          break;
        }
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    assert(ready, "Verification server failed to start: " + serverOutput);
    const signIn = await request("/api/auth/sign-in/email", "POST", {
      email: "admin@example.test",
      password,
    });
    assert.equal(signIn.status, 200, JSON.stringify(signIn.data));
    const adminCookie = signIn.cookie;
    const voterRecord = {
      voterId: "VERIFY-VOTER-001",
      firstName: "Test",
      surname: "Voter",
      middleName: "",
      dateOfBirth: "1990-01-01",
      email: "voter@example.test",
      phoneNumber: "",
      state: "Edo",
      lga: "Oredo",
      ward: "GRA/Etete",
      pollingUnit: "Demo unit",
      senatorialDistrict: "Edo South",
      federalConstituency: "Oredo",
      stateConstituency: "Oredo East",
      status: "active",
      isEligible: true,
    };
    assert.equal(
      (await request("/api/voters", "POST", voterRecord)).status,
      403,
    );
    assert.equal(
      (await request("/api/voters", "POST", voterRecord, adminCookie)).status,
      200,
    );
    const activation = await request("/api/register", "POST", {
      voterId: voterRecord.voterId,
      fullName: "Test Voter",
      password,
      confirmPassword: password,
    });
    assert.equal(activation.status, 200, JSON.stringify(activation.data));
    const voterCookie = activation.cookie;
    assert(voterCookie, "Activation must establish a session.");
    assert.equal(
      (
        await request("/api/register", "POST", {
          voterId: voterRecord.voterId,
          fullName: "Test Voter",
          password,
          confirmPassword: password,
        })
      ).status,
      400,
    );
    assert.equal(
      (await request("/api/admin/elections", "POST", {}, voterCookie)).status,
      403,
    );
    const startTime = new Date(Date.now() - 60000).toISOString(),
      endTime = new Date(Date.now() + 3600000).toISOString();
    const e = await request(
      "/api/admin/elections",
      "POST",
      {
        title: "Verification election",
        slug: "verification-election",
        category: "federal",
        electionDate: startTime,
        startTime,
        endTime,
        status: "draft",
        electoralAuthority: "Academic verification",
        geographicScope: "Nigeria",
        isPublished: false,
      },
      adminCookie,
    );
    assert.equal(e.status, 201, JSON.stringify(e.data));
    const eventId = e.data.event._id;
    const party = await request(
      "/api/admin/parties",
      "POST",
      { name: "Verification Party", abbreviation: "VFY", color: "#087345" },
      adminCookie,
    );
    assert.equal(party.status, 201);
    const partyId = party.data.party._id;
    const makeRace = async (office: string, state = "", district = "") => {
      const r = await request(
        "/api/admin/races",
        "POST",
        {
          electionEventId: eventId,
          title: "Verification " + office + " " + state,
          office,
          geographicLevel:
            office === "PRESIDENT" ? "national" : "senatorial_district",
          state,
          senatorialDistrict: district,
          startsAt: startTime,
          endsAt: endTime,
          status: "scheduled",
        },
        adminCookie,
      );
      assert.equal(r.status, 201, JSON.stringify(r.data));
      return r.data.race._id as string;
    };
    const race1 = await makeRace("PRESIDENT"),
      race2 = await makeRace("SENATOR", "Edo", "Edo South"),
      outside = await makeRace("SENATOR", "Lagos", "Lagos West");
    const makeCandidate = async (raceId: string) => {
      const r = await request(
        "/api/admin/candidates",
        "POST",
        {
          electionRaceId: raceId,
          partyId,
          fullName: "Fictional Candidate",
          ballotPosition: 1,
        },
        adminCookie,
      );
      assert.equal(r.status, 201, JSON.stringify(r.data));
      return r.data.candidate._id as string;
    };
    const c1 = await makeCandidate(race1),
      c2 = await makeCandidate(race2),
      c3 = await makeCandidate(outside);
    const vote = (raceId: string, candidateId: string, cookie = voterCookie) =>
      request(
        "/api/voter/races/" + raceId + "/vote",
        "POST",
        { candidateId },
        cookie,
      );
    assert.equal((await vote(race1, c1, "")).status, 401);
    assert.equal(
      (await vote(race1, c1)).status,
      403,
      "Draft event must block its scheduled race.",
    );
    assert.equal(
      (await request("/api/elections/" + eventId)).status,
      404,
      "Draft event must not leak.",
    );
    assert.equal(
      (
        await request(
          "/api/admin/elections/" + eventId + "/status",
          "PATCH",
          { status: "ongoing" },
          adminCookie,
        )
      ).status,
      200,
    );
    assert.equal((await vote(outside, c3)).status, 403);
    assert.equal((await vote(race1, c2)).status, 403);
    const concurrent = await Promise.all([vote(race1, c1), vote(race1, c1)]);
    assert.deepEqual(concurrent.map((r) => r.status).sort(), [200, 409]);
    assert.equal(
      (await vote(race2, c2)).status,
      200,
      "Distinct races in one event must be allowed.",
    );
    const recorded = await db.collection("anonymous_ballots").findOne({ raceId: new ObjectId(race1) });
    assert.ok(recorded);
    const publicCount = async () => {
      const cutoff = resultCutoff();
      const response = await request("/api/races/" + race1 + "/results");
      if (+cutoff === +resultCutoff()) {
        const expected = recorded.submittedAt < cutoff ? 1 : 0;
        assert.equal(response.data.turnout, expected);
        assert.equal(response.data.candidates[0].votes, expected);
      }
      return response;
    };
    const hidden = await publicCount();
    assert.equal(hidden.data.resultState, "live");
    assert.equal(
      (
        await request(
          "/api/admin/races/" + race1 + "/publish",
          "POST",
          {},
          adminCookie,
        )
      ).status,
      400,
    );
    assert.equal(
      (
        await request(
          "/api/admin/elections/" + eventId + "/status",
          "PATCH",
          { status: "completed" },
          adminCookie,
        )
      ).status,
      200,
    );
    assert.equal((await vote(outside, c3)).status, 403);
    assert.equal(
      (await request("/api/races/" + race1 + "/results")).data.resultState,
      "provisional",
    );
    assert.equal(
      (
        await request(
          "/api/admin/races/" + race1 + "/publish",
          "POST",
          {},
          adminCookie,
        )
      ).status,
      200,
    );
    await publicCount();
    assert.equal(
      (
        await request(
          "/api/admin/elections/" + eventId + "/status",
          "PATCH",
          { status: "ongoing" },
          adminCookie,
        )
      ).status,
      400,
    );
    const dashboard = await request(
      "/api/voter/eligible-races",
      "GET",
      undefined,
      voterCookie,
    );
    assert(!("dateOfBirth" in dashboard.data.voter));
    assert(!("email" in dashboard.data.voter));
    assert(!("authUserId" in dashboard.data.voter));
    const audits = await db
      .collection("administrative_audit_log")
      .find()
      .toArray();
    assert(audits.length > 0);
    assert(
      audits.every((a) => !("candidateId" in a) && !("ballotReceipt" in a)),
    );
    console.log(
      "PASS: live API authentication, admin denial, activation/claim protection, draft secrecy, eligibility, cross-race rejection, concurrent duplicate prevention, multiple races, public provisional totals, deliberate publication, aggregation, closed-election protection, minimal voter DTO, and safe audit records.",
    );
  } finally {
    server?.kill();
    if (!databaseName.startsWith("electoral_verify_"))
      throw new Error("Refusing cleanup outside verification database.");
    await db.dropDatabase();
    await client.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
