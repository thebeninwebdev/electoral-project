import assert from "node:assert/strict";
import test from "node:test";
import { resolveElectionAction } from "../lib/elections/action";
import { checkVoteRetry } from "../lib/elections/vote-retry";

const race = { id: "race-1", effectiveStatus: "ongoing", hasVoted: false, isDemo: true };

test("an eligible open race is directly votable", () => {
  assert.equal(resolveElectionAction(race, true).kind, "vote");
});

test("an open race already voted in is recorded, not replayable", () => {
  assert.equal(resolveElectionAction({ ...race, hasVoted: true }, true).kind, "recorded");
});

test("a completed demo race remains replayable after prior participation", () => {
  assert.equal(resolveElectionAction({ ...race, effectiveStatus: "completed", hasVoted: true }, true).kind, "replay");
});

test("scheduled, cancelled and suspended races cannot be replayed", () => {
  assert.equal(resolveElectionAction({ ...race, effectiveStatus: "scheduled" }, true).kind, "upcoming");
  assert.equal(resolveElectionAction({ ...race, effectiveStatus: "cancelled" }, true).kind, "unavailable");
  assert.equal(resolveElectionAction({ ...race, effectiveStatus: "suspended" }, true).kind, "unavailable");
});

test("retry checks the existing practice ballot without submitting another vote", async () => {
  let requests = 0;
  const result = await checkVoteRetry("/api/practice/sessions/existing", true, async (url, options) => {
    requests++;
    assert.equal(url, "/api/practice/sessions/existing");
    assert.equal(options.method, "GET");
    assert.equal(options.cache, "no-store");
    assert.equal(options.body, undefined);
    return Response.json({ total: 1 });
  });
  assert.equal(requests, 1);
  assert.equal(result, "recorded");
});

test("live retry requires confirmed participation and never assumes a ballot was recorded", async () => {
  const endpoint = "/api/voter/races/race-1/status";
  assert.equal(await checkVoteRetry(endpoint, false, async () => Response.json({ recorded: true })), "recorded");
  assert.equal(await checkVoteRetry(endpoint, false, async () => Response.json({ recorded: false })), "unconfirmed");
  assert.equal(await checkVoteRetry(endpoint, true, async () => Response.json({ total: 0 })), "unconfirmed");
  assert.equal(await checkVoteRetry(endpoint, false, async () => Response.json({ total: 1 })), "unconfirmed");
});

test("expired sessions, malformed responses and network failures do not claim a duplicate vote was blocked", async () => {
  for (const status of [401, 404]) {
    assert.equal(await checkVoteRetry("/status", true, async () => Response.json({ message: "Expired" }, { status })), "expired");
  }
  assert.equal(await checkVoteRetry("/status", true, async () => Response.json({ total: 1 }, { status: 500 })), "unconfirmed");
  assert.equal(await checkVoteRetry("/status", true, async () => new Response("invalid JSON")), "unconfirmed");
  assert.equal(await checkVoteRetry("/status", true, async () => { throw new Error("offline"); }), "unconfirmed");
});
