import assert from "node:assert/strict";
import {
  resultState,
  effectiveStatus,
  raceStatus,
  canPublishResults,
} from "../lib/elections/lifecycle";
import { isVoterEligibleForRace } from "../lib/elections/race-eligibility";
import { raceInputSchema } from "../lib/elections/domain";
const now = new Date("2026-09-11T12:00:00Z");
const race = {
  status: "ongoing",
  startsAt: "2026-09-11T10:00:00Z",
  endsAt: "2026-09-11T14:00:00Z",
};
const event = {
  status: "ongoing",
  isPublished: true,
  startTime: race.startsAt,
  endTime: race.endsAt,
};
assert.equal(raceStatus(race, event, now), "ongoing");
for (const status of ["draft", "cancelled", "completed"])
  assert.notEqual(raceStatus(race, { ...event, status }, now), "ongoing");
assert.equal(raceStatus(race, { ...event, isPublished: false }, now), "draft");
assert.equal(
  raceStatus(
    race,
    {
      ...event,
      startTime: "2026-09-12T10:00:00Z",
      endTime: "2026-09-12T14:00:00Z",
    },
    now,
  ),
  "scheduled",
);
assert.equal(effectiveStatus("ongoing", race.startsAt, now, now), "completed");
assert.equal(effectiveStatus("ongoing", "bad date", race.endsAt, now), "draft");
assert.equal(canPublishResults(race, event, now), false);
assert.equal(
  canPublishResults(race, { ...event, status: "completed" }, now),
  true,
);
assert.equal(
  canPublishResults(
    { ...race, status: "cancelled" },
    { ...event, status: "completed" },
    now,
  ),
  false,
);
const voter = {
  state: "Edo",
  lga: "Oredo",
  ward: "GRA/Etete",
  senatorialDistrict: "Edo South",
  status: "active" as const,
  registrationStatus: "verified" as const,
  isEligible: true,
};
assert.equal(isVoterEligibleForRace(voter, { office: "PRESIDENT" }), true);
assert.equal(
  isVoterEligibleForRace(voter, {
    office: "SENATOR",
    scopeKey: "edo:edo-south",
  }),
  true,
);
assert.equal(
  isVoterEligibleForRace(voter, {
    office: "SENATOR",
    scopeKey: "lagos:lagos-west",
  }),
  false,
);
assert.equal(
  isVoterEligibleForRace(
    { ...voter, status: "suspended" },
    { office: "PRESIDENT" },
  ),
  false,
);
assert.equal(
  isVoterEligibleForRace(
    { ...voter, registrationStatus: "unverified" },
    { office: "PRESIDENT" },
  ),
  false,
);
assert.equal(
  isVoterEligibleForRace(
    { ...voter, senatorialDistrict: "" },
    { office: "SENATOR", scopeKey: "edo" },
  ),
  false,
);
assert.equal(
  raceInputSchema.safeParse({
    electionEventId: "a".repeat(24),
    title: "Invalid president",
    office: "PRESIDENT",
    geographicLevel: "local_government_area",
    state: "Edo",
    localGovernmentArea: "Oredo",
    startsAt: race.startsAt,
    endsAt: race.endsAt,
  }).success,
  false,
);
console.log(
  "PASS: lifecycle boundaries, parent state, publication prerequisites, geography, verification, suspension, and office validation.",
);

assert.equal(resultState(race, event, now), "live");
for (const status of ["draft", "cancelled"]) assert.equal(resultState({...race,status},event,now),"unavailable");
assert.equal(resultState(race,{...event,isPublished:false},now),"unavailable");
assert.equal(resultState({...race,startsAt:"2026-09-12T10:00:00Z",endsAt:"2026-09-12T14:00:00Z"},event,now),"unavailable");
assert.equal(resultState(race,{...event,status:"completed"},now),"provisional");
assert.equal(resultState({...race,resultsPublishedAt:now},{...event,status:"completed"},now),"published");
console.log("PASS: public live/provisional/final counts and private draft/upcoming/cancelled races.");
