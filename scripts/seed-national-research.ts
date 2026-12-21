import { loadEnvConfig } from "@next/env";
import { readFileSync } from "node:fs";
import mongoose from "mongoose";
import { Candidate, ElectionEvent, ElectionGeography, ElectionRace, PoliticalParty } from "../models/election-domain";
import { normalizeGeoKey, scopedKey } from "../lib/elections/domain";
import { ResearchTally } from "../models/research-tally";
import { isRetiredEvent, RESEARCH_NAMESPACE, RESEARCH_START, RESEARCH_END, RESEARCH_PUBLISHED, RESEARCH_EVENT_COUNT, RESEARCH_RACE_COUNT } from "../lib/elections/catalogue";

loadEnvConfig(process.cwd());
const geography = JSON.parse(readFileSync("data/nigeria-states-lgas.json", "utf8")) as Record<string, string[]>;
const FCT = "Federal Capital Territory";
const states = Object.keys(geography).filter((state) => state !== FCT).sort();
const offCycle = new Set(["Anambra", "Bayelsa", "Edo", "Ekiti", "Imo", "Kogi", "Ondo", "Osun"]);
const namespace = RESEARCH_NAMESPACE;
const publishedAt = new Date(RESEARCH_PUBLISHED);
function illustrativeVotes(office: Office, index: number, ballotPosition: number) {
  // Fixed values only. Not cast ballots, sampled opinions, or actual turnout.
  const base = office === "PRESIDENT" ? 32000
    : office === "GOVERNOR" ? 3800
    : 360;
  const variation = (index * 37 + ballotPosition * 83 + 11) % 130;
  return base + (variation - 50) * Math.max(1, Math.round(base / 330));
}
type Status = "completed";
type Category = "federal" | "state" | "local";
type Office = "PRESIDENT" | "GOVERNOR" | "LOCAL_GOVERNMENT_CHAIRMAN" | "AREA_COUNCIL_CHAIRMAN";
type Window = { start: Date; end: Date; status: Status };
type EventPlan = Window & { slug: string; title: string; category: Category; state?: string; scope: string; authority: string };
type RacePlan = { eventSlug: string; office: Office; title: string; state?: string; council?: string; window: Window };

// Fixed fictional research scenario dated to the owner's September 2026 project defence.
// This is not a historical Nigerian general election or evidence of when software was deployed.
const fixedWindow: Window = {
  status: "completed",
  start: new Date(RESEARCH_START),
  end: new Date(RESEARCH_END),
};

function buildPlan() {
  const total = Object.values(geography).reduce((n, lg) => n + lg.length, 0);
  if (states.length !== 36 || Object.keys(geography).length !== 37 || total !== 774 || geography[FCT].length !== 6) {
    throw new Error("Geography fixture must contain 36 states and six FCT area councils (774 units).");
  }
  const events: EventPlan[] = [];
  const races: RacePlan[] = [];
  const fed = fixedWindow;
  const federal = namespace + "-presidential";
  events.push({ ...fed, slug: federal, title: "Fictional Nigerian Presidential Election", category: "federal", scope: "Nigeria", authority: "INEC (simulated reference)" });
  races.push({ eventSlug: federal, office: "PRESIDENT", title: "Presidential Election (Fictional)", window: fed });
  const governorshipStates = states.filter((state) => !offCycle.has(state));
  if (governorshipStates.length !== 28) throw new Error("Expected 28 regular-cycle governorship states.");
  for (const state of governorshipStates) {
    const slug = namespace + "-governor-" + normalizeGeoKey(state);
    const win = fixedWindow;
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
  for (const state of states) {
    const win = fixedWindow;
    const slug = namespace + "-local-" + normalizeGeoKey(state);
    events.push({ ...win, slug, title: "Fictional " + state + " Local Council Elections", category: "local", state, scope: state + " State", authority: state + " State Independent Electoral Commission (simulated reference)" });
    for (const { council } of selected.filter((entry) => entry.state === state)) {
      races.push({ eventSlug: slug, office: "LOCAL_GOVERNMENT_CHAIRMAN", title: council + " Chairmanship (Fictional)", state, council, window: win });
    }
  }
  const fct = fixedWindow;
  const fctSlug = namespace + "-fct-councils";
  events.push({ ...fct, slug: fctSlug, title: "Fictional FCT Area Council Elections", category: "local", state: "FCT", scope: FCT, authority: "INEC (simulated reference)" });
  for (const label of geography[FCT]) {
    const council = label === "Municipal" ? "Abuja Municipal" : label;
    races.push({ eventSlug: fctSlug, office: "AREA_COUNCIL_CHAIRMAN", title: council + " Area Council Chairmanship (Fictional)", state: "FCT", council, window: fct });
  }
  if (events.length !== RESEARCH_EVENT_COUNT || races.length !== RESEARCH_RACE_COUNT) throw new Error("Unexpected national scenario size.");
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

async function importCatalogue(plan: ReturnType<typeof buildPlan>, inspectOnly: boolean) {
  const database = process.env.MONGODB_DB ?? "";
  const coexist = process.argv.includes("--into-existing-demo");
  const confirmedDb = process.argv.find((arg) => arg.startsWith("--database="))?.slice("--database=".length);
  if (!inspectOnly && process.env.RESEARCH_SEED_APPLY !== "YES") throw new Error("Explicit RESEARCH_SEED_APPLY=YES is required.");
  if (coexist) {
    if (!database || confirmedDb !== database) throw new Error("Coexisting import requires --database=<exact MONGODB_DB>.");
  } else if (!/(^|[_-])(research|demo|sandbox)([_-]|$)/i.test(database)) {
    throw new Error("An isolated research/demo/sandbox MONGODB_DB is required unless explicitly importing alongside the retired academic demo.");
  }
  if (!process.env.MONGODB_URI || process.env.NODE_ENV === "production") throw new Error("Database URI required; run the maintenance command outside the production application process.");
  await mongoose.connect(process.env.MONGODB_URI, { dbName: database, serverSelectionTimeoutMS: 8000, ...(inspectOnly ? { autoIndex: false, autoCreate: false } : {}) });
  try {
    const db = mongoose.connection.db;
    if (!db) throw new Error("No database connection.");
    const sensitive = await Promise.all(["voters", "race_participation", "anonymous_ballots"].map((collection) => db.collection(collection).estimatedDocumentCount()));
    // The original empty-sandbox path remains deliberately strict.
    if (!coexist && sensitive.some(Boolean)) throw new Error("Database already has voter or ballot records; refusing to seed.");
    const existingEvents = await ElectionEvent().find().select("slug isDemo").lean();
    const expectedSlugs = new Set(plan.events.map((event) => event.slug));
    const compatible = existingEvents.every((event) => event.isDemo === true && (isRetiredEvent(event) || expectedSlugs.has(event.slug)));
    if (!compatible || (coexist && !existingEvents.length)) {
      throw new Error("Refusing import: the selected database is not the known academic demo or contains unrecognised elections.");
    }
    // Reuse existing authored parties only when their identity matches.
    const existingParties = await PoliticalParty().find({ abbreviation: { $in: parties.map((party) => party.abbreviation) } }).lean();
    if (existingParties.some((row) => !row.isDemo || !row.isActive || !parties.some((party) => party.abbreviation === row.abbreviation && party.name === row.name))) {
      throw new Error("An authored research party identifier conflicts with existing data. No catalogue changes made.");
    }
    console.log(JSON.stringify({
      mode: inspectOnly ? "database-inspection" : "insert-only-import",
      database, existingLegacyEvents: existingEvents.filter(isRetiredEvent).length,
      existingResearchEvents: existingEvents.filter((event) => expectedSlugs.has(event.slug)).length,
      plannedResearchEvents: plan.events.length, plannedResearchRaces: plan.races.length,
      note: "Existing voter, ballot, participation and election records are preserved. Only missing fixture records are inserted.",
    }, null, 2));
    if (inspectOnly) return;
    // Disable automatic update timestamps for insert-only upserts. Existing
    // rows are unchanged even when a previous import is retried.
    const timestamps = { createdAt: new Date(), updatedAt: new Date() };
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
    await ElectionGeography().bulkWrite(geo.map((g) => ({ updateOne: { filter: { key: g.key }, update: { $setOnInsert: { ...timestamps, ...g, isDemo: true } }, upsert: true } })), { ordered: false, timestamps: false });
    await PoliticalParty().bulkWrite(parties.map((p) => ({ updateOne: { filter: { abbreviation: p.abbreviation }, update: { $setOnInsert: { ...timestamps, ...p, logo: "", isDemo: true, isActive: true } }, upsert: true } })), { ordered: false, timestamps: false });
    const partyRows = await PoliticalParty().find({ abbreviation: { $in: parties.map((p) => p.abbreviation) } }).select("_id abbreviation").lean();
    const partyIds = new Map(partyRows.map((p) => [p.abbreviation, p._id]));
    await ElectionEvent().bulkWrite(plan.events.map((e) => ({ updateOne: {
      filter: { slug: e.slug }, update: { $setOnInsert: {
        ...timestamps, slug: e.slug, title: e.title, description: "Academic fictional research scenario. No real election event or results.",
        category: e.category, electionDate: e.start, startTime: e.start, endTime: e.end, timezone: "Africa/Lagos",
        status: e.status, electoralAuthority: e.authority, geographicScope: e.scope,
        state: e.state, stateKey: normalizeGeoKey(e.state), isPublished: true, isDemo: true,
      } }, upsert: true,
    } })), { ordered: false, timestamps: false });
    const eventRows = await ElectionEvent().find({ slug: { $in: plan.events.map((e) => e.slug) } }).select("_id slug").lean();
    const eventIds = new Map(eventRows.map((e) => [e.slug, e._id]));
    if (eventIds.size !== plan.events.length) throw new Error("Event count validation failed.");
    await ElectionRace().bulkWrite(plan.races.map((r, i) => ({ updateOne: {
      filter: { electionEventId: eventIds.get(r.eventSlug), office: r.office, scopeKey: scope(r) },
      update: { $setOnInsert: {
        ...timestamps, electionEventId: eventIds.get(r.eventSlug), office: r.office, scopeKey: scope(r), title: r.title,
        description: "Research-only fictional race with imaginary candidates.",
        geographicLevel: r.office === "PRESIDENT" ? "national" : r.office === "GOVERNOR" ? "state" : r.office === "AREA_COUNCIL_CHAIRMAN" ? "area_council" : "local_government_area",
        state: r.state, stateKey: normalizeGeoKey(r.state),
        localGovernmentArea: r.office === "LOCAL_GOVERNMENT_CHAIRMAN" ? r.council : undefined,
        localGovernmentAreaKey: r.office === "LOCAL_GOVERNMENT_CHAIRMAN" ? normalizeGeoKey(r.council) : undefined,
        areaCouncil: r.office === "AREA_COUNCIL_CHAIRMAN" ? r.council : undefined,
        areaCouncilKey: r.office === "AREA_COUNCIL_CHAIRMAN" ? normalizeGeoKey(r.council) : undefined,
        status: r.window.status, startsAt: r.window.start, endsAt: r.window.end,
        displayOrder: i, isDemo: true, resultsPublishedAt: publishedAt,
      } }, upsert: true,
    } })), { ordered: false, timestamps: false });
    const raceRows = await ElectionRace().find({ electionEventId: { $in: [...eventIds.values()] } }).select("_id electionEventId office scopeKey").lean();
    const raceIds = new Map(raceRows.map((r) => [String(r.electionEventId) + "|" + r.office + "|" + r.scopeKey, r._id]));
    if (raceIds.size !== plan.races.length) throw new Error("Race count validation failed.");
    const candidates = plan.races.flatMap((race, i) => parties.map((party, j) => {
      const partyId = partyIds.get(party.abbreviation);
      const raceId = raceIds.get(String(eventIds.get(race.eventSlug)) + "|" + race.office + "|" + scope(race));
      if (!partyId || !raceId) throw new Error("Missing party/race reference.");
      const name = nameFor(i * 3 + j);
      return { updateOne: { filter: { electionRaceId: raceId, partyId }, update: { $setOnInsert: {
        ...timestamps, electionRaceId: raceId, partyId, fullName: name, ballotPosition: j + 1,
        biography: name + " is a wholly fictional candidate for this software test.",
        manifesto: "Fictional platform covering public services and accountability.",
        photograph: "", isActive: true, isDemo: true,
        runningMate: { fullName: nameFor(1800 + i * 3 + j), title: race.office === "PRESIDENT" ? "Vice President" : race.office === "GOVERNOR" ? "Deputy Governor" : "Vice Chairman" },
      } }, upsert: true } };
    }));
    await Candidate().bulkWrite(candidates, { ordered: false, timestamps: false });
    const candidateRows = await Candidate()
      .find({ electionRaceId: { $in: [...raceIds.values()] } })
      .select("_id electionRaceId ballotPosition").lean();
    if (candidateRows.length !== plan.races.length * parties.length)
      throw new Error("Candidate count mismatch; refusing to generate misleading result totals.");
    const indexByRace = new Map(plan.races.map((race, index) => [
      String(raceIds.get(String(eventIds.get(race.eventSlug)) + "|" + race.office + "|" + scope(race))), index,
    ]));
    await ResearchTally().bulkWrite(candidateRows.map((candidate) => {
      const index = indexByRace.get(String(candidate.electionRaceId));
      if (index === undefined) throw new Error("Candidate is not assigned to a recognised race.");
      return { updateOne: {
        filter: { raceId: candidate.electionRaceId, candidateId: candidate._id },
        update: { $setOnInsert: {
          raceId: candidate.electionRaceId,
          candidateId: candidate._id,
          votes: illustrativeVotes(plan.races[index].office, index, candidate.ballotPosition),
          fixture: namespace,
        } },
        upsert: true,
      } };
    }), { ordered: false, timestamps: false });
    console.log(JSON.stringify({
      seeded: true, database, geographies: geo.length, events: plan.events.length,
      races: plan.races.length, candidates: candidates.length,
      fictionalResultRows: candidateRows.length, ballotsCreated: 0,
    }, null, 2));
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
  console.log(JSON.stringify({ mode: process.argv.includes("--apply") ? "apply" : "dry-run", geographicUnits: 774, events: plan.events.length, racesByOffice: offices, fictionalCandidates: plan.races.length * parties.length, fictionalResultRows: plan.races.length * parties.length, actualVoteRecordsWritten: 0, note: "Fictional scenario: September 15, 2026, 08:00 to 17:00 WAT. All races remain closed. Completed research races are replayable without modifying fixed fictional results." }, null, 2));
  if (process.argv.includes("--apply") && process.argv.includes("--inspect")) throw new Error("Use either --inspect or --apply, not both.");
  if (process.argv.includes("--apply") || process.argv.includes("--inspect")) await importCatalogue(plan, process.argv.includes("--inspect"));
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
