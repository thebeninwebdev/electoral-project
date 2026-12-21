import assert from "node:assert/strict";
import test from "node:test";
import { resolveElectionAction } from "../lib/elections/action";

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
