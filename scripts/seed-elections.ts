import { loadEnvConfig } from "@next/env";
import mongoose from "mongoose";
import {
  Candidate,
  ElectionEvent,
  ElectionGeography,
  ElectionRace,
  PoliticalParty,
} from "../models/election-domain";
import { AnonymousBallot, RaceParticipation } from "../models/race-vote";
import { normalizeGeoKey, scopedKey } from "../lib/elections/domain";

loadEnvConfig(process.cwd());
const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB ?? "electoral_voting";
if (!uri) throw new Error("MONGODB_URI must be configured.");
if (process.env.LEGACY_TEST_SEED !== "YES" || process.env.NODE_ENV === "production" || !/(^|[_-])(test|verify|sandbox)([_-]|$)/i.test(dbName)) {
  throw new Error("The legacy catalogue is retired. This destructive fixture seed is restricted to explicit isolated test databases (LEGACY_TEST_SEED=YES). Use research:seed:plan for the public catalogue.");
}

const scenario = process.env.ELECTION_SEED_SCENARIO ?? "multiple_ongoing";
const now = new Date();
const day = 86_400_000;
// Only an isolated test fixture; it cannot create public catalogue entries.
const testingEnd = new Date(
  process.env.ELECTION_VOTING_END ?? new Date(now.getTime() + day).toISOString(),
);
const windows = {
  multiple_ongoing: {
    start: new Date(now.getTime() - day),
    end: testingEnd,
    status: "ongoing",
  },
  ongoing: {
    start: new Date(now.getTime() - day),
    end: testingEnd,
    status: "ongoing",
  },
  scheduled: {
    start: new Date(now.getTime() + 14 * day),
    end: new Date(now.getTime() + 15 * day),
    status: "scheduled",
  },
  completed: {
    start: new Date(now.getTime() - 14 * day),
    end: new Date(now.getTime() - 13 * day),
    status: "completed",
  },
} as const;
const window =
  windows[scenario as keyof typeof windows] ?? windows.multiple_ongoing;

const parties = [
  { name: "All Progressives Congress", abbreviation: "APC", color: "#16a34a" },
  { name: "Peoples Democratic Party", abbreviation: "PDP", color: "#dc2626" },
  { name: "Labour Party", abbreviation: "LP", color: "#dc2626" },
  { name: "New Nigeria Peoples Party", abbreviation: "NNPP", color: "#2563eb" },
];

const geographies = [
  ["nigeria", "Nigeria", "national", null, false],
  ["edo", "Edo", "state", "nigeria", false],
  ["edo:edo-south", "Edo South", "senatorial_district", "edo", false],
  ["edo:oredo", "Oredo", "local_government_area", "edo", false],
  ["edo:oredo-federal", "Oredo", "federal_constituency", "edo", false],
  ["edo:oredo-east", "Oredo East", "state_constituency", "edo:oredo", false],
  ["edo:oredo-west", "Oredo West", "state_constituency", "edo:oredo", false],
  ["edo:oredo:gra-etete", "GRA/Etete", "ward", "edo:oredo", false],
  ["edo:oredo:new-benin-1", "New Benin I", "ward", "edo:oredo", false],
  ["lagos", "Lagos", "state", "nigeria", false],
  ["lagos:lagos-west", "Lagos West", "senatorial_district", "lagos", false],
  ["lagos:ikeja", "Ikeja", "local_government_area", "lagos", false],
  ["lagos:ikeja-federal", "Ikeja", "federal_constituency", "lagos", false],
  ["lagos:ikeja-i", "Ikeja I", "state_constituency", "lagos:ikeja", false],
  ["lagos:ikeja-ii", "Ikeja II", "state_constituency", "lagos:ikeja", false],
  ["lagos:ikeja:ikeja-ward-a", "Ikeja Ward A", "ward", "lagos:ikeja", false],
  ["lagos:ikeja:onigbongbo", "Onigbongbo", "ward", "lagos:ikeja", false],
  ["fct", "Federal Capital Territory", "state", "nigeria", true],
  ["fct:fct", "FCT Senatorial District", "senatorial_district", "fct", true],
  ["fct:amac", "Abuja Municipal Area Council", "area_council", "fct", true],
  ["fct:amac-bwari", "AMAC/Bwari", "federal_constituency", "fct", true],
  ["fct:amac:gwarinpa", "Gwarinpa", "ward", "fct:amac", true],
  ["fct:amac:city-centre", "City Centre", "ward", "fct:amac", true],
] as const;

type EventSeed = {
  slug: string;
  title: string;
  description: string;
  category: "federal" | "state" | "local";
  authority: string;
  scope: string;
  state?: string;
  lga?: string;
  areaCouncil?: string;
};
const events: EventSeed[] = [
  {
    slug: "demo-federal-general-election",
    title: "Demonstration Federal General Election",
    description:
      "Demonstration data only: nationwide presidential and selected constituency races.",
    category: "federal",
    authority: "INEC",
    scope: "Nigeria",
  },
  {
    slug: "demo-edo-state-election",
    title: "Demonstration Edo State Election",
    description: "Demonstration Edo governorship and assembly races.",
    category: "state",
    authority: "INEC",
    scope: "Edo State",
    state: "Edo",
  },
  {
    slug: "demo-lagos-state-election",
    title: "Demonstration Lagos State Election",
    description: "Demonstration Lagos governorship and assembly races.",
    category: "state",
    authority: "INEC",
    scope: "Lagos State",
    state: "Lagos",
  },
  {
    slug: "demo-edo-oredo-local-election",
    title: "Demonstration Oredo Local Election",
    description: "Demonstration Oredo chairmanship and ward races.",
    category: "local",
    authority: "Edo State Independent Electoral Commission",
    scope: "Oredo LGA",
    state: "Edo",
    lga: "Oredo",
  },
  {
    slug: "demo-lagos-ikeja-local-election",
    title: "Demonstration Ikeja Local Election",
    description: "Demonstration Ikeja chairmanship and ward races.",
    category: "local",
    authority: "Lagos State Independent Electoral Commission",
    scope: "Ikeja LGA",
    state: "Lagos",
    lga: "Ikeja",
  },
  {
    slug: "demo-fct-amac-election",
    title: "Demonstration AMAC Area Council Election",
    description: "Demonstration FCT area council and ward races.",
    category: "local",
    authority: "INEC",
    scope: "Abuja Municipal Area Council",
    state: "FCT",
    areaCouncil: "Abuja Municipal",
  },
];

type RaceSeed = {
  event: string;
  office: string;
  title: string;
  level: string;
  state?: string;
  district?: string;
  federal?: string;
  assembly?: string;
  lga?: string;
  council?: string;
  ward?: string;
  order: number;
};
const races: RaceSeed[] = [
  {
    event: events[0].slug,
    office: "PRESIDENT",
    title: "Presidential Election",
    level: "national",
    order: 1,
  },
  {
    event: events[0].slug,
    office: "SENATOR",
    title: "Edo South Senatorial Election",
    level: "senatorial_district",
    state: "Edo",
    district: "Edo South",
    order: 2,
  },
  {
    event: events[0].slug,
    office: "SENATOR",
    title: "Lagos West Senatorial Election",
    level: "senatorial_district",
    state: "Lagos",
    district: "Lagos West",
    order: 2,
  },
  {
    event: events[0].slug,
    office: "SENATOR",
    title: "FCT Senatorial Election",
    level: "senatorial_district",
    state: "FCT",
    district: "FCT",
    order: 2,
  },
  {
    event: events[0].slug,
    office: "HOUSE_OF_REPRESENTATIVES",
    title: "Oredo Federal Constituency Election",
    level: "federal_constituency",
    state: "Edo",
    federal: "Oredo",
    order: 3,
  },
  {
    event: events[0].slug,
    office: "HOUSE_OF_REPRESENTATIVES",
    title: "Ikeja Federal Constituency Election",
    level: "federal_constituency",
    state: "Lagos",
    federal: "Ikeja",
    order: 3,
  },
  {
    event: events[0].slug,
    office: "HOUSE_OF_REPRESENTATIVES",
    title: "AMAC/Bwari Federal Constituency Election",
    level: "federal_constituency",
    state: "FCT",
    federal: "AMAC/Bwari",
    order: 3,
  },
  {
    event: events[1].slug,
    office: "GOVERNOR",
    title: "Edo Governorship Election",
    level: "state",
    state: "Edo",
    order: 1,
  },
  {
    event: events[1].slug,
    office: "STATE_HOUSE_OF_ASSEMBLY",
    title: "Oredo East Assembly Election",
    level: "state_constituency",
    state: "Edo",
    assembly: "Oredo East",
    order: 2,
  },
  {
    event: events[1].slug,
    office: "STATE_HOUSE_OF_ASSEMBLY",
    title: "Oredo West Assembly Election",
    level: "state_constituency",
    state: "Edo",
    assembly: "Oredo West",
    order: 2,
  },
  {
    event: events[2].slug,
    office: "GOVERNOR",
    title: "Lagos Governorship Election",
    level: "state",
    state: "Lagos",
    order: 1,
  },
  {
    event: events[2].slug,
    office: "STATE_HOUSE_OF_ASSEMBLY",
    title: "Ikeja I Assembly Election",
    level: "state_constituency",
    state: "Lagos",
    assembly: "Ikeja I",
    order: 2,
  },
  {
    event: events[2].slug,
    office: "STATE_HOUSE_OF_ASSEMBLY",
    title: "Ikeja II Assembly Election",
    level: "state_constituency",
    state: "Lagos",
    assembly: "Ikeja II",
    order: 2,
  },
  {
    event: events[3].slug,
    office: "LOCAL_GOVERNMENT_CHAIRMAN",
    title: "Oredo Chairmanship Election",
    level: "local_government_area",
    state: "Edo",
    lga: "Oredo",
    order: 1,
  },
  {
    event: events[3].slug,
    office: "WARD_COUNCILLOR",
    title: "GRA/Etete Councillorship Election",
    level: "ward",
    state: "Edo",
    lga: "Oredo",
    ward: "GRA/Etete",
    order: 2,
  },
  {
    event: events[3].slug,
    office: "WARD_COUNCILLOR",
    title: "New Benin I Councillorship Election",
    level: "ward",
    state: "Edo",
    lga: "Oredo",
    ward: "New Benin I",
    order: 2,
  },
  {
    event: events[4].slug,
    office: "LOCAL_GOVERNMENT_CHAIRMAN",
    title: "Ikeja Chairmanship Election",
    level: "local_government_area",
    state: "Lagos",
    lga: "Ikeja",
    order: 1,
  },
  {
    event: events[4].slug,
    office: "WARD_COUNCILLOR",
    title: "Ikeja Ward A Councillorship Election",
    level: "ward",
    state: "Lagos",
    lga: "Ikeja",
    ward: "Ikeja Ward A",
    order: 2,
  },
  {
    event: events[4].slug,
    office: "WARD_COUNCILLOR",
    title: "Onigbongbo Councillorship Election",
    level: "ward",
    state: "Lagos",
    lga: "Ikeja",
    ward: "Onigbongbo",
    order: 2,
  },
  {
    event: events[5].slug,
    office: "AREA_COUNCIL_CHAIRMAN",
    title: "AMAC Chairmanship Election",
    level: "area_council",
    state: "FCT",
    council: "Abuja Municipal",
    order: 1,
  },
  {
    event: events[5].slug,
    office: "WARD_COUNCILLOR",
    title: "Gwarinpa Councillorship Election",
    level: "ward",
    state: "FCT",
    council: "Abuja Municipal",
    ward: "Gwarinpa",
    order: 2,
  },
  {
    event: events[5].slug,
    office: "WARD_COUNCILLOR",
    title: "City Centre Councillorship Election",
    level: "ward",
    state: "FCT",
    council: "Abuja Municipal",
    ward: "City Centre",
    order: 2,
  },
];

const candidateNames = [
  ["Amara Okoye", "Tunde Balogun"],
  ["Sadiq Lawal", "Bisi Afolayan"],
  ["Nneka Eze", "Kabiru Musa"],
  ["Efosa Igbinovia", "Zainab Umar"],
];

function scope(race: RaceSeed) {
  switch (race.office) {
    case "PRESIDENT":
      return "nigeria";
    case "SENATOR":
      return scopedKey(race.state, race.district);
    case "HOUSE_OF_REPRESENTATIVES":
      return scopedKey(race.state, race.federal);
    case "GOVERNOR":
      return normalizeGeoKey(race.state);
    case "STATE_HOUSE_OF_ASSEMBLY":
      return scopedKey(race.state, race.assembly);
    case "LOCAL_GOVERNMENT_CHAIRMAN":
      return scopedKey(race.state, race.lga);
    case "AREA_COUNCIL_CHAIRMAN":
      return scopedKey("fct", race.council);
    default:
      return scopedKey(race.state, race.council ?? race.lga, race.ward);
  }
}

async function main() {
  await mongoose.connect(uri!, { dbName });
  try {
    for (const [key, name, level, parentKey, isFct] of geographies)
      await ElectionGeography().updateOne(
        { key },
        {
          $set: {
            key,
            name,
            level,
            parentKey,
            stateKey: key.split(":")[0],
            isFct,
            isDemo: true,
          },
        },
        { upsert: true },
      );
    const partyDocs = new Map<string, { _id: mongoose.Types.ObjectId }>();
    for (const party of parties) {
      const doc = await PoliticalParty().findOneAndUpdate(
        { abbreviation: party.abbreviation },
        { $set: { ...party, logo: "", isActive: true, isDemo: true } },
        { upsert: true, returnDocument: "after" },
      );
      partyDocs.set(party.abbreviation, {
        _id: doc._id as mongoose.Types.ObjectId,
      });
    }
    const eventDocs = new Map<string, { _id: mongoose.Types.ObjectId }>();
    for (const event of events) {
      const doc = await ElectionEvent().findOneAndUpdate(
        { slug: event.slug },
        {
          $set: {
            title: event.title,
            slug: event.slug,
            description: event.description,
            category: event.category,
            electionDate: window.start,
            startTime: window.start,
            endTime: window.end,
            timezone: "Africa/Lagos",
            status: window.status,
            electoralAuthority: event.authority,
            geographicScope: event.scope,
            state: event.state,
            stateKey: normalizeGeoKey(event.state),
            localGovernmentArea: event.lga,
            localGovernmentAreaKey: normalizeGeoKey(event.lga),
            areaCouncil: event.areaCouncil,
            areaCouncilKey: normalizeGeoKey(event.areaCouncil),
            isPublished: true,
            isDemo: true,
          },
        },
        { upsert: true, returnDocument: "after" },
      );
      eventDocs.set(event.slug, { _id: doc._id as mongoose.Types.ObjectId });
    }
    let raceCount = 0,
      candidateCount = 0;
    for (const race of races) {
      const event = eventDocs.get(race.event)!;
      const doc = await ElectionRace().findOneAndUpdate(
        {
          electionEventId: event._id,
          office: race.office,
          scopeKey: scope(race),
        },
        {
          $set: {
            electionEventId: event._id,
            office: race.office,
            title: race.title,
            description: "Fictional demonstration race.",
            geographicLevel: race.level,
            scopeKey: scope(race),
            state: race.state,
            stateKey: normalizeGeoKey(race.state),
            senatorialDistrict: race.district,
            senatorialDistrictKey: normalizeGeoKey(race.district),
            federalConstituency: race.federal,
            federalConstituencyKey: normalizeGeoKey(race.federal),
            stateConstituency: race.assembly,
            stateConstituencyKey: normalizeGeoKey(race.assembly),
            localGovernmentArea: race.lga,
            localGovernmentAreaKey: normalizeGeoKey(race.lga),
            areaCouncil: race.council,
            areaCouncilKey: normalizeGeoKey(race.council),
            ward: race.ward,
            wardKey: normalizeGeoKey(race.ward),
            status: window.status,
            resultsPublishedAt: null,
            startsAt: window.start,
            endsAt: window.end,
            displayOrder: race.order,
            isDemo: true,
          },
        },
        { upsert: true, returnDocument: "after" },
      );
      raceCount++;
      const candidateIds: mongoose.Types.ObjectId[] = [];
      for (let i = 0; i < parties.length; i++) {
        const party = partyDocs.get(parties[i].abbreviation)!;
        const pair = candidateNames[(raceCount + i) % candidateNames.length];
        const supportsMate = [
          "PRESIDENT",
          "GOVERNOR",
          "LOCAL_GOVERNMENT_CHAIRMAN",
          "AREA_COUNCIL_CHAIRMAN",
        ].includes(race.office);
        const title =
          race.office === "PRESIDENT"
            ? "Vice President"
            : race.office === "GOVERNOR"
              ? "Deputy Governor"
              : "Vice Chairman";
        const candidate = await Candidate().findOneAndUpdate(
          { electionRaceId: doc._id, partyId: party._id },
          {
            $set: {
              electionRaceId: doc._id,
              partyId: party._id,
              fullName: `${pair[0]} ${raceCount}`,
              photograph: "",
              biography:
                "Fictional person created only for software demonstration.",
              manifesto:
                "Demonstration manifesto focused on accountable public service.",
              ballotPosition: i + 1,
              runningMate: supportsMate
                ? { fullName: `${pair[1]} ${raceCount}`, title }
                : undefined,
              isActive: true,
              isDemo: true,
            },
          },
          { upsert: true, returnDocument: "after" },
        );
        candidateIds.push(candidate._id as mongoose.Types.ObjectId);
        candidateCount++;
      }

      const demoReceiptPrefix = `demo-seed:${doc._id}:`;
      await Promise.all([
        AnonymousBallot().deleteMany({
          raceId: doc._id,
          receipt: { $regex: `^${demoReceiptPrefix}` },
        }),
        RaceParticipation().deleteMany({
          raceId: doc._id,
          ballotReceipt: { $regex: `^${demoReceiptPrefix}` },
        }),
      ]);
      const ballots: Array<{
        raceId: mongoose.Types.ObjectId;
        candidateId: mongoose.Types.ObjectId;
        receipt: string;
        submittedAt: Date;
      }> = [];
      const participations: Array<{
        voterId: mongoose.Types.ObjectId;
        raceId: mongoose.Types.ObjectId;
        ballotReceipt: string;
        votedAt: Date;
      }> = [];
      for (
        let candidateIndex = 0;
        candidateIndex < candidateIds.length;
        candidateIndex++
      ) {
        const voteCount =
          48 + raceCount * 7 + (candidateIds.length - candidateIndex) * 19;
        for (let voteIndex = 0; voteIndex < voteCount; voteIndex++) {
          const receipt = `${demoReceiptPrefix}${candidateIndex}:${voteIndex}`;
          ballots.push({
            raceId: doc._id as mongoose.Types.ObjectId,
            candidateId: candidateIds[candidateIndex],
            receipt,
            submittedAt: window.start,
          });
          participations.push({
            voterId: new mongoose.Types.ObjectId(),
            raceId: doc._id as mongoose.Types.ObjectId,
            ballotReceipt: receipt,
            votedAt: window.start,
          });
        }
      }
      await Promise.all([
        AnonymousBallot().insertMany(ballots),
        RaceParticipation().insertMany(participations),
      ]);
    }
    console.log(
      JSON.stringify({
        scenario,
        parties: partyDocs.size,
        geographies: geographies.length,
        events: eventDocs.size,
        races: raceCount,
        candidates: candidateCount,
        sampleVotes: "seeded for every race",
      }),
    );
  } finally {
    await mongoose.disconnect();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
