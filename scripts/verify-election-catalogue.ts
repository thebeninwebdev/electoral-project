import assert from "node:assert/strict";
import test from "node:test";
import { resolveElectionAction } from "../lib/elections/action";
import { eventStatus, raceStatus, resultState } from "../lib/elections/lifecycle";
import {
  RETIRED_EVENT_SLUGS, RESEARCH_NAMESPACE, RESEARCH_START, RESEARCH_END,
  catalogueEventView, catalogueRaceView, hasCompleteResearchTallies,
  isLegacyDemoEvent, isLockedCatalogueEvent, publicElectionFilter,
} from "../lib/elections/catalogue";

const now = new Date("2026-12-21T13:00:00+01:00");
const startsAt = new Date("2026-12-19T08:00:00+01:00");
const endsAt = new Date("2026-12-31T23:59:59.999+01:00");
const reopened = { status: "ongoing", startsAt, endsAt };
const event = { status: "ongoing", startTime: startsAt, endTime: endsAt, isPublished: true };
const research = { ...event, slug: RESEARCH_NAMESPACE + "-presidential" };

test("all six original demo events stay closed and replayable even if unpublished or scheduled to close in the future", () => {
  assert.equal(RETIRED_EVENT_SLUGS.length, 6);
  for (const slug of RETIRED_EVENT_SLUGS) {
    for (const isPublished of [true, false]) {
      const original = { ...event, slug, isDemo: true, isPublished };
      assert.equal(eventStatus(original, now), "completed");
      assert.equal(raceStatus(reopened, original, now), "completed");
      assert.equal(resultState(reopened, original, now), "provisional");
      assert.ok(isLockedCatalogueEvent(original));
      assert.ok(isLegacyDemoEvent(original));
      const visible = catalogueEventView(original);
      assert.equal(visible.isPublished, true);
      assert.equal(visible.status, "completed");
      assert.equal(visible.endTime, endsAt);
      assert.equal(original.isPublished, isPublished); // no database mutation
      assert.equal(catalogueRaceView(reopened, original).status, "completed");
      assert.equal(catalogueRaceView(reopened, original).endsAt, endsAt);
      assert.equal(raceStatus({ ...reopened, status: "cancelled" }, original, now), "cancelled");
      assert.equal(raceStatus({ ...reopened, status: "draft" }, original, now), "draft");
      assert.equal(resolveElectionAction({ id: slug, hasVoted: true, isDemo: true, effectiveStatus: raceStatus(reopened, original, now) }, true).label, "Simulate voting");
    }
    assert.equal(eventStatus({ ...event, slug, isDemo: false }, now), "cancelled");
  }
  assert.deepEqual(publicElectionFilter().$or[1], { slug: { $in: [...RETIRED_EVENT_SLUGS] }, isDemo: true });
});

test("reopened research metadata never permits live voting or changes the historical dates", () => {
  assert.equal(eventStatus(research, now), "completed");
  assert.equal(raceStatus(reopened, research, now), "completed");
  assert.ok(isLockedCatalogueEvent(research));
  const e = catalogueEventView(research);
  const r = catalogueRaceView(reopened, research);
  assert.equal(e.startTime.toISOString(), new Date(RESEARCH_START).toISOString());
  assert.equal(e.endTime.toISOString(), new Date(RESEARCH_END).toISOString());
  assert.equal(r.startsAt.toISOString(), new Date(RESEARCH_START).toISOString());
  assert.equal(r.endsAt.toISOString(), new Date(RESEARCH_END).toISOString());
  assert.equal(research.status, "ongoing"); // no mutation
  const action = resolveElectionAction({ id: "president", hasVoted: true, isDemo: true, effectiveStatus: raceStatus(reopened, research, now) }, true);
  assert.equal(action.kind, "replay");
  assert.equal("href" in action && action.href, "/voter/practice/president");
});

test("normal manually created elections retain temporal lifecycle and result rules", () => {
  const normal = { ...event, slug: "new-verification-election" };
  assert.equal(isLockedCatalogueEvent(normal), false);
  assert.equal(raceStatus(reopened, normal, now), "ongoing");
  assert.equal(raceStatus(reopened, normal, endsAt), "completed");
  assert.equal(raceStatus({ ...reopened, status: "completed" }, normal, new Date(startsAt.getTime() - 1)), "completed");
  assert.equal(raceStatus(reopened, normal, new Date(startsAt.getTime() - 1)), "scheduled");
  assert.equal(raceStatus(reopened, { ...normal, status: "cancelled" }, now), "cancelled");
  assert.equal(raceStatus(reopened, { ...normal, isPublished: false }, now), "draft");
  assert.equal(resultState({ ...reopened, resultsPublishedAt: now }, normal, endsAt), "published");
});

test("an administrator cannot mark the previous quarter-hour tally final", () => {
  const closed = { ...event, status: "completed" };
  const published = { ...reopened, resultsPublishedAt: "2026-12-28T11:08:00Z" };
  const now = new Date("2026-12-28T11:09:00Z");
  const next = new Date("2026-12-28T11:15:00Z");
  assert.equal(resultState(published, closed, now, new Date("2026-12-28T11:00:00Z")), "provisional");
  assert.equal(resultState(published, closed, next, next), "published");
});

test("research tally validation rejects missing, duplicate, foreign and invalid rows", () => {
  const candidates = ["a", "b", "c"].map((_id) => ({ _id }));
  const tallies = candidates.map((candidate, index) => ({ candidateId: candidate._id, votes: index * 100 }));
  assert.ok(hasCompleteResearchTallies(candidates, tallies));
  assert.equal(hasCompleteResearchTallies(candidates, tallies.slice(0, 2)), false);
  assert.equal(hasCompleteResearchTallies(candidates, [tallies[0], tallies[0], tallies[2]]), false);
  assert.equal(hasCompleteResearchTallies(candidates, [...tallies.slice(0, 2), { candidateId: "x", votes: 100 }]), false);
  for (const votes of [-1, 1.5, Infinity, NaN]) {
    assert.equal(hasCompleteResearchTallies(candidates, [{ candidateId: "a", votes }, ...tallies.slice(1)]), false);
  }
  assert.equal(hasCompleteResearchTallies(candidates.slice(0, 2), tallies.slice(0, 2)), false);
});
