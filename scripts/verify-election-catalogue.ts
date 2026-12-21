import assert from "node:assert/strict";
import test from "node:test";
import { resolveElectionAction } from "../lib/elections/action";
import { eventStatus, raceStatus, resultState } from "../lib/elections/lifecycle";
import {
  RETIRED_EVENT_SLUGS, RESEARCH_NAMESPACE, RESEARCH_START, RESEARCH_END,
  catalogueEventView, catalogueRaceView, hasCompleteResearchTallies,
  isLockedCatalogueEvent, publicElectionFilter,
} from "../lib/elections/catalogue";

const now = new Date("2026-12-21T13:00:00+01:00");
const startsAt = new Date("2026-12-19T08:00:00+01:00");
const endsAt = new Date("2026-12-31T23:59:59.999+01:00");
const reopened = { status: "ongoing", startsAt, endsAt };
const event = { status: "ongoing", startTime: startsAt, endTime: endsAt, isPublished: true };
const research = { ...event, slug: RESEARCH_NAMESPACE + "-presidential" };

test("all six old seed events fail closed even with a valid ongoing window", () => {
  assert.equal(RETIRED_EVENT_SLUGS.length, 6);
  for (const slug of RETIRED_EVENT_SLUGS) {
    const archived = { ...event, slug };
    assert.equal(eventStatus(archived, now), "cancelled");
    assert.equal(raceStatus(reopened, archived, now), "cancelled");
    assert.equal(resultState(reopened, archived, now), "unavailable");
    assert.ok(isLockedCatalogueEvent(archived));
    assert.ok(publicElectionFilter().slug.$nin.includes(slug));
  }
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
