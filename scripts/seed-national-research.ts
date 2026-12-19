import { loadEnvConfig } from "@next/env";
import { readFileSync } from "node:fs";
import mongoose from "mongoose";
import { Candidate, ElectionEvent, ElectionGeography, ElectionRace, PoliticalParty } from "../models/election-domain";
import { normalizeGeoKey, scopedKey } from "../lib/elections/domain";

loadEnvConfig(process.cwd());
const geography = JSON.parse(readFileSync("data/nigeria-states-lgas.json", "utf8")) as Record<string, string[]>;
const FCT = "Federal Capital Territory";
const states = Object.keys(geography).filter((state) => state !== FCT).sort();
const offCycle = new Set(["Anambra", "Bayelsa", "Edo", "Ekiti", "Imo", "Kogi", "Ondo", "Osun"]);
const day = 86400000;
const namespace = "research-nationwide-v1";
type Status = "scheduled" | "ongoing" | "completed";
type Category = "federal" | "state" | "local";
type Office = "PRESIDENT" | "GOVERNOR" | "LOCAL_GOVERNMENT_CHAIRMAN" | "AREA_COUNCIL_CHAIRMAN";
type Window = { start: Date; end: Date; status: Status };
type EventPlan = Window & { slug: string; title: string; category: Category; state?: string; scope: string; authority: string };
type RacePlan = { eventSlug: string; office: Office; title: string; state?: string; council?: string; window: Window };

function windowFor(status: Status, now: Date, offset = 0): Window {
  const t = now.getTime();
  if (status === "completed") return { status, start: new Date(t - (22 + offset) * day), end: new Date(t - (21 + offset) * day) };
  if (status === "ongoing") return { status, start: new Date(t - (4 + offset) * 3600000), end: new Date(t + (30 - offset) * 3600000) };
  return { status, start: new Date(t + (10 + offset) * day), end: new Date(t + (11 + offset) * day) };
}

function buildPlan(now = new Date()) {
  const total = Object.values(geography).reduce((n, lg) => n + lg.length, 0);
  if (states.length !== 36 || Object.keys(geography).length !== 37 || total !== 774 || geography[FCT].length !== 6) {
    throw new Error("Geography fixture must contain 36 states and six FCT area councils (774 units).");
  }
  const events: EventPlan[] = [];
  const races: RacePlan[] = [];
  const fed = windowFor("scheduled", now, 1);
  const federal = namespace + "-presidential";
  events.push({ ...fed, slug: federal, title: "Fictional Nigerian Presidential Election", category: "federal", scope: "Nigeria", authority: "INEC (simulated reference)" });
  races.push({ eventSlug: federal, office: "PRESIDENT", title: "Presidential Election (Fictional)", window: fed });
  const governorshipStates = states.filter((state) => !offCycle.has(state));
  if (governorshipStates.length !== 28) throw new Error("Expected 28 regular-cycle governorship states.");
  for (const state of governorshipStates) {
    const slug = namespace + "-governor-" + normalizeGeoKey(state);
    const win = windowFor("scheduled", now, 3);
    events.push({ ...win, slug, title: "Fictional " + state + " Governorship Election", category: "state", state, scope: state + " State", authority: "INEC (simulated reference)" });
    races.push({ eventSlug: slug, office: "GOVERNOR", title: state + " Governorship (Fictional)", state, window: win });
  }
  // Allocate 494 real-named LGAs across all states, then add all 6 FCT councils.
  // Round-robin coverage avoids over-representing alphabetically first states.
  const selected: Array<{ state: string; council: string }> = [];
  for (let index = 0; selected.length < 494; index++) {
    for (const state of states) {
      const council = geography[state][index];
      if (council && selected.length < 494) selected.push({ state, council });
    }
  }
  for (const [i, state] of states.entries()) {
    const status: Status = i % 3 === 0 ? "ongoing" : i % 3 === 1 ? "scheduled" : "completed";
    const win = windowFor(status, now, i % 4);
    const slug = namespace + "-local-" + normalizeGeoKey(state);
    events.push({ ...win, slug, title: "Fictional " + state + " Local Council Elections", category: "local", state, scope: state + " State", authority: state + " State Independent Electoral Commission (simulated reference)" });
    for (const { council } of selected.filter((entry) => entry.state === state)) {
      races.push({ eventSlug: slug, office: "LOCAL_GOVERNMENT_CHAIRMAN", title: council + " Chairmanship (Fictional)", state, council, window: win });
    }
  }
  const fct = windowFor("ongoing", now);
  const fctSlug = namespace + "-fct-councils";
  events.push({ ...fct, slug: fctSlug, title: "Fictional FCT Area Council Elections", category: "local", state: "FCT", scope: FCT, authority: "INEC (simulated reference)" });
  for (const label of geography[FCT]) {
    const council = label === "Municipal" ? "Abuja Municipal" : label;
    races.push({ eventSlug: fctSlug, office: "AREA_COUNCIL_CHAIRMAN", title: council + " Area Council Chairmanship (Fictional)", state: "FCT", council, window: fct });
  }
  if (events.length !== 66 || races.length !== 529) throw new Error("Unexpected national scenario size.");
  const ids = new Set(races.map((r) => [r.eventSlug, r.office, r.state, r.council].join("|")));
  if (ids.size !== races.length) throw new Error("Duplicate geographic races in manifest.");
  return { events, races, governorshipStates, selected };
}

const parties = [
  { abbreviation: "RPA", name: "Research Participation Alliance (Fictional)", color: "#16734f" },
  { abbreviation: "CSP", name: "Civic Service Platform (Fictional)", color: "#355aa6" },
  { abbreviation: "PDC", name: "Public Development Coalition (Fictional)", color: "#8055a7" },
];
const given = ["Ada", "Amina", "Ayo", "Bamidele", "Binta", "Chika", "Chinwe", "Dayo", "Efe", "Emeka", "Fatima", "Femi", "Funmi", "Hadiza", "Halima", "Hauwa", "Ibrahim", "Ifunanya", "Ijeoma", "Ikechukwu", "Kehinde", "Ladi", "Maryam", "Musa", "Ngozi", "Nneka", "Obinna", "Oluchi", "Oluwaseun", "Opeyemi", "Rashidat", "Sadiq", "Samuel", "Segun", "Seyi", "Tari", "Tayo", "Uche", "Yahaya", "Zainab"];
const family = ["Abubakar", "Adebowale", "Adeyemi", "Agbaje", "Akinwale", "Alabi", "Aliyu", "Anyanwu", "Balogun", "Bello", "Danjuma", "Eke", "Ekwueme", "Eze", "Garba", "Hassan", "Ibrahim", "Idowu", "Igbinedion", "Iroegbu", "Jimoh", "Kalu", "Lawal", "Madaki", "Mohammed", "Musa", "Nnamdi", "Nwachukwu", "Nwosu", "Obi", "Ofor", "Ogundele", "Okafor", "Okeke", "Okonkwo", "Okoro", "Olaniyan", "Oladipo", "Olawale", "Oluwaseyi", "Onyema", "Osagie", "Osei", "Oyebode", "Sani", "Suleiman", "Umar", "Umeh", "Usman", "Yakubu"];
const nameFor = (n: number) => given[n % given.length] + " " + family[Math.floor(n / given.length) % family.length];
function scope(r: RacePlan) {
  if (r.office === "PRESIDENT") return "nigeria";
  if (r.office === "GOVERNOR") return normalizeGeoKey(r.state);
  return scopedKey(r.office === "AREA_COUNCIL_CHAIRMAN" ? "fct" : r.state, r.council);
}

async function apply(plan: ReturnType<typeof buildPlan>) {
  const database = process.env.MONGODB_DB ?? "";
  if (process.env.RESEARCH_SEED_APPLY !== "YES") throw new Error("Explicit RESEARCH_SEED_APPLY=YES is required.");
  if (!/(^|[_-])(research|demo|sandbox)([_-]|$)/i.test(database)) throw new Error("Isolated research/demo/sandbox MONGODB_DB name required; refusing primary database.");
  if (!process.env.MONGODB_URI || process.env.NODE_ENV === "production") throw new Error("Database URI required; production process forbidden.");
  await mongoose.connect(process.env.MONGODB_URI, { dbName: database, serverSelectionTimeoutMS: 8000 });
  try {
    const db = mongoose.connection.db;
    if (!db) throw new Error("No database connection.");
    const sensitive = await Promise.all(["voters", "race_participation", "anonymous_ballots"].map((collection) => db.collection(collection).estimatedDocumentCount()));
    if (sensitive.some(Boolean)) throw new Error("Database already has voter or ballot records; refusing to seed.");
    const geo = [
      { key: "nigeria", name: "Nigeria", level: "national", parentKey: null, stateKey: "nigeria", isFct: false },
      ...Object.keys(geography).map((state) => ({ key: state === FCT ? "fct" : normalizeGeoKey(state), name: state, level: "state", parentKey: "nigeria", stateKey: state === FCT ? "fct" : normalizeGeoKey(state), isFct: state === FCT })),
      ...Object.entries(geography).flatMap(([state, units]) => {
        const fct = state === FCT;
        const stateKey = fct ? "fct" : normalizeGeoKey(state);
        return units.map((value) => {
          const name = fct && value === "Municipal" ? "Abuja Municipal" : value;
          return { key: stateKey + ":" + normalizeGeoKey(name), name, level: fct ? "area_council" : "local_government_area", parentKey: stateKey, stateKey, isFct: fct };
        });
      }),
    ];
    await ElectionGeography().bulkWrite(geo.map((g) => ({ updateOne: { filter: { key: g.key }, update: { $setOnInsert: { ...g, isDemo: true } }, upsert: true } })), { ordered: false });
    await PoliticalParty().bulkWrite(parties.map((p) => ({ updateOne: { filter: { abbreviation: p.abbreviation }, update: { $setOnInsert: { ...p, logo: "", isDemo: true, isActive: true } }, upsert: true } })), { ordered: false });
    const partyRows = await PoliticalParty().find({ abbreviation: { $in: parties.map((p) => p.abbreviation) } }).select("_id abbreviation").lean();
    const partyIds = new Map(partyRows.map((p) => [p.abbreviation, p._id]));
    await ElectionEvent().bulkWrite(plan.events.map((e) => ({ updateOne: {
      filter: { slug: e.slug }, update: { $setOnInsert: {
        slug: e.slug, title: e.title, description: "Academic fictional research scenario. No real election event or results.",
        category: e.category, electionDate: e.start, startTime: e.start, endTime: e.end, timezone: "Africa/Lagos",
        status: e.status, electoralAuthority: e.authority, geographicScope: e.scope,
        state: e.state, stateKey: normalizeGeoKey(e.state), isPublished: true, isDemo: true,
      } }, upsert: true,
    } })), { ordered: false });
    const eventRows = await ElectionEvent().find({ slug: { $in: plan.events.map((e) => e.slug) } }).select("_id slug").lean();
    const eventIds = new Map(eventRows.map((e) => [e.slug, e._id]));
    if (eventIds.size !== plan.events.length) throw new Error("Event count validation failed.");
    await ElectionRace().bulkWrite(plan.races.map((r, i) => ({ updateOne: {
      filter: { electionEventId: eventIds.get(r.eventSlug), office: r.office, scopeKey: scope(r) },
      update: { $setOnInsert: {
        electionEventId: eventIds.get(r.eventSlug), office: r.office, scopeKey: scope(r), title: r.title,
        description: "Research-only fictional race with imaginary candidates.",
        geographicLevel: r.office === "PRESIDENT" ? "national" : r.office === "GOVERNOR" ? "state" : r.office === "AREA_COUNCIL_CHAIRMAN" ? "area_council" : "local_government_area",
        state: r.state, stateKey: normalizeGeoKey(r.state),
        localGovernmentArea: r.office === "LOCAL_GOVERNMENT_CHAIRMAN" ? r.council : undefined,
        localGovernmentAreaKey: r.office === "LOCAL_GOVERNMENT_CHAIRMAN" ? normalizeGeoKey(r.council) : undefined,
        areaCouncil: r.office === "AREA_COUNCIL_CHAIRMAN" ? r.council : undefined,
        areaCouncilKey: r.office === "AREA_COUNCIL_CHAIRMAN" ? normalizeGeoKey(r.council) : undefined,
        status: r.window.status, startsAt: r.window.start, endsAt: r.window.end,
        displayOrder: i, isDemo: true, resultsPublishedAt: null,
      } }, upsert: true,
    } })), { ordered: false });
    const raceRows = await ElectionRace().find({ electionEventId: { $in: [...eventIds.values()] } }).select("_id electionEventId office scopeKey").lean();
    const raceIds = new Map(raceRows.map((r) => [String(r.electionEventId) + "|" + r.office + "|" + r.scopeKey, r._id]));
    if (raceIds.size !== plan.races.length) throw new Error("Race count validation failed.");
    const candidates = plan.races.flatMap((race, i) => parties.map((party, j) => {
      const partyId = partyIds.get(party.abbreviation);
      const raceId = raceIds.get(String(eventIds.get(race.eventSlug)) + "|" + race.office + "|" + scope(race));
      if (!partyId || !raceId) throw new Error("Missing party/race reference.");
      const name = nameFor(i * 3 + j);
      return { updateOne: { filter: { electionRaceId: raceId, partyId }, update: { $setOnInsert: {
        electionRaceId: raceId, partyId, fullName: name, ballotPosition: j + 1,
        biography: name + " is a wholly fictional candidate for this software test.",
        manifesto: "Fictional platform covering public services and accountability.",
        photograph: "", isActive: true, isDemo: true,
        runningMate: { fullName: nameFor(1800 + i * 3 + j), title: race.office === "PRESIDENT" ? "Vice President" : race.office === "GOVERNOR" ? "Deputy Governor" : "Vice Chairman" },
      } }, upsert: true } };
    }));
    await Candidate().bulkWrite(candidates, { ordered: false });
    console.log(JSON.stringify({ seeded: true, database, geographies: geo.length, events: plan.events.length, races: plan.races.length, candidates: candidates.length, ballotsCreated: 0 }, null, 2));
  } finally {
    await mongoose.disconnect();
  }
}

async function main() {
  const plan = buildPlan();
  const offices = plan.races.reduce<Record<string, number>>((out, race) => {
    out[race.office] = (out[race.office] ?? 0) + 1;
    return out;
  }, {});
  console.log(JSON.stringify({ mode: process.argv.includes("--apply") ? "apply" : "dry-run", geographicUnits: 774, events: plan.events.length, racesByOffice: offices, fictionalCandidates: plan.races.length * parties.length, actualVoteRecordsWritten: 0, note: "Fictional calendar dates are relative to first seeding; completed races stay closed. Permanent browser practice remains independently restartable." }, null, 2));
  if (process.argv.includes("--apply")) await apply(plan);
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
