import "server-only";
import { randomUUID } from "crypto";
import { Types } from "mongoose";
import { eventStatus, raceStatus, canPublishResults, resultState } from "./lifecycle";
import { catalogueEventView, catalogueRaceView, hasCompleteResearchTallies, isLockedCatalogueEvent, isResearchEvent, publicElectionFilter, RESEARCH_NAMESPACE, RESEARCH_PUBLISHED } from "./catalogue";
import { DomainError } from "@/lib/api-error";
import { audited } from "@/lib/audit";
import { getSimulationSession } from "@/lib/simulation/session";
import { connectMongoose } from "@/lib/db/mongoose";
import {
  candidateInputSchema,
  electionEventInputSchema,
  normalizeGeoKey,
  raceInputSchema,
  raceScope,
} from "@/lib/elections/domain";
import {
  isVoterEligibleForRace,
} from "@/lib/elections/race-eligibility";
import {
  Candidate,
  ElectionEvent,
  ElectionRace,
  PoliticalParty,
} from "@/models/election-domain";
import { AnonymousBallot, RaceParticipation } from "@/models/race-vote";
import { publicTallies } from "./public-tallies";
import { resultCutoff } from "./result-window";
import { ResearchTally } from "@/models/research-tally";
import type { VoterDocument } from "@/models/voter";
import type { SimulationSessionDocument } from "@/models/simulation-session";
import type {
  ElectionEventData,
  ElectionRaceData,
  CandidateData,
} from "@/models/election-domain";
type VoterDashboard = {
  voter: Pick<
    VoterDocument,
    | "firstName"
    | "surname"
    | "state"
    | "lga"
    | "areaCouncil"
    | "ward"
    | "pollingUnit"
    | "registrationStatus"
    | "isDemo"
    | "status"
    | "isEligible"
  >;
  events: Array<
    ElectionEventData & {
      id: string;
      effectiveStatus: string;
      races: Array<
        ElectionRaceData & {
          id: string;
          effectiveStatus: string;
          hasVoted: boolean;
          candidateCount: number;
        }
      >;
    }
  >;
};
type PublicResultEvent = ElectionEventData & {
  id: string;
  effectiveStatus: string;
  races: Array<
    ElectionRaceData & {
      id: string;
      effectiveStatus: string;
      resultsPublished: boolean;
      resultState: ReturnType<typeof resultState>;
      turnout: number | null;
      resultSource?: "fictional_fixture" | "recorded_ballots";
      candidates: Array<CandidateData & { id: string; votes: number }>;
    }
  >;
};

// A transaction increments voteRevision and touches updatedAt on every vote.
const publicFields = "-voteRevision -updatedAt";
const id = (value: unknown) => String(value);
const plain = <T>(value: T): T => JSON.parse(JSON.stringify(value));

export async function getAuthenticatedVoter() {
  const session = await getSimulationSession();
  if (!session || !session._id) return null;
  const voter = { _id: session._id, firstName: "Simulation visitor", surname: "", state: session.state, lga: session.lga, pollingUnit: "Academic simulation", registrationStatus: "verified" as const, status: "active" as const, isEligible: true, isDemo: true } as unknown as VoterDocument & { _id: NonNullable<SimulationSessionDocument["_id"]> };
  return { session, voter, verified: true };
}

export async function listElectionEvents(status?: string) {
  await connectMongoose();
  const events = await ElectionEvent()
    .find(publicElectionFilter())
    .select(publicFields)
    .sort({ startTime: 1 })
    .lean();
  const mapped = events.map((event) => ({
    ...catalogueEventView(event),
    id: id(event._id),
    effectiveStatus: eventStatus(event),
  }));
  return plain(
    status
      ? mapped.filter((event) => event.effectiveStatus === status)
      : mapped,
  );
}

export async function getElectionEvent(eventId: string) {
  if (!Types.ObjectId.isValid(eventId)) return null;
  await connectMongoose();
  const event = await ElectionEvent()
    .findOne({
      _id: eventId,
      ...publicElectionFilter(),
    })
    .select(publicFields)
    .lean();
  return event
    ? plain({
        ...catalogueEventView(event),
        id: id(event._id),
        effectiveStatus: eventStatus(event),
      })
    : null;
}

export async function getRacesForEvent(eventId: string) {
  if (!Types.ObjectId.isValid(eventId)) return [];
  await connectMongoose();
  const event = await getElectionEvent(eventId);
  if (!event) return [];
  const races = await ElectionRace()
    .find({
      electionEventId: eventId,
      status: { $nin: ["draft", "cancelled"] },
    })
    .select(publicFields)
    .sort({ displayOrder: 1, title: 1 })
    .lean();
  return plain(
    races.map((race) => ({
      ...catalogueRaceView(race, event),
      id: id(race._id),
      effectiveStatus: raceStatus(race, event),
    })),
  );
}

export async function getCandidatesForRace(raceId: string) {
  if (!Types.ObjectId.isValid(raceId)) return [];
  await connectMongoose();
  const race = await ElectionRace().findById(raceId).lean();
  if (
    !race ||
    ["draft", "cancelled"].includes(race.status) ||
    !(await getElectionEvent(String(race.electionEventId)))
  )
    return [];
  const candidates = await Candidate()
    .find({ electionRaceId: raceId, isActive: true })
    .sort({ ballotPosition: 1 })
    .populate("partyId")
    .lean();
  return plain(
    candidates.map((candidate) => ({ ...candidate, id: id(candidate._id) })),
  );
}

export async function getVoterElectionDashboard(): Promise<VoterDashboard | null> {
  const context = await getAuthenticatedVoter();
  if (!context) return null;
  await connectMongoose();
  const events = await ElectionEvent()
    .find(publicElectionFilter())
    .select(publicFields)
    .sort({ startTime: 1 })
    .lean();
  const eventIds = events.map((event) => event._id);
  const races = await ElectionRace()
    .find({
      electionEventId: { $in: eventIds },
      status: { $nin: ["draft", "cancelled"] },
    })
    .select(publicFields)
    .sort({ displayOrder: 1 })
    .lean();
  const eligibleRaces = races.filter((race) =>
    isVoterEligibleForRace(context.voter, race, context.verified),
  );
  const participations = await RaceParticipation()
    .find({
      voterId: context.voter._id,
      raceId: { $in: eligibleRaces.map((race) => race._id) },
    })
    .lean();
  const candidateCounts = await Candidate().aggregate<{ _id: Types.ObjectId; count: number }>([
    { $match: { electionRaceId: { $in: eligibleRaces.map((race) => race._id) }, isActive: true } },
    { $group: { _id: "$electionRaceId", count: { $sum: 1 } } },
  ]);
  const counts = new Map(candidateCounts.map((item) => [id(item._id), item.count]));
  const voted = new Set(participations.map((item) => id(item.raceId)));
  const byEvent = new Map<string, typeof eligibleRaces>();
  for (const race of eligibleRaces) {
    const key = id(race.electionEventId);
    byEvent.set(key, [...(byEvent.get(key) ?? []), race]);
  }
  return plain({
    voter: {
      firstName: context.voter.firstName,
      surname: context.voter.surname,
      state: context.voter.state,
      lga: context.voter.lga,
      areaCouncil: context.voter.areaCouncil,
      ward: context.voter.ward,
      pollingUnit: context.voter.pollingUnit,
      registrationStatus: context.voter.registrationStatus,
      isDemo: context.voter.isDemo === true,
      status: context.voter.status,
      isEligible: context.voter.isEligible,
    },
    events: events
      .filter((event) => byEvent.has(id(event._id)))
      .map((event) => ({
        ...catalogueEventView(event),
        id: id(event._id),
        effectiveStatus: eventStatus(event),
        races: (byEvent.get(id(event._id)) ?? []).map((race) => ({
          ...catalogueRaceView(race, event),
          id: id(race._id),
          hasVoted: voted.has(id(race._id)),
          candidateCount: counts.get(id(race._id)) ?? 0,
          effectiveStatus: raceStatus(race, event),
        })),
      })),
  });
}

export async function getVoterBallot(eventId: string) {
  const dashboard = await getVoterElectionDashboard();
  if (!dashboard) return null;
  const event = dashboard.events.find(
    (item: { id: string }) => item.id === eventId,
  );
  if (!event) return { ...dashboard, event: null };
  const candidates = await Candidate()
    .find({
      electionRaceId: {
        $in: event.races.map((race: { id: string }) => race.id),
      },
      isActive: true,
    })
    .sort({ ballotPosition: 1 })
    .populate("partyId")
    .lean();
  return plain({
    ...dashboard,
    event: {
      ...event,
      races: event.races.map((race: { id: string }) => ({
        ...race,
        candidates: candidates
          .filter((candidate) => id(candidate.electionRaceId) === race.id)
          .map((candidate) => ({ ...candidate, id: id(candidate._id) })),
      })),
    },
  });
}

export async function getRaceForVoter(raceId: string) {
  const context = await getAuthenticatedVoter();
  if (!context || !Types.ObjectId.isValid(raceId))
    return {
      context,
      race: null,
      candidates: [],
      eligible: false,
      hasVoted: false,
    };
  await connectMongoose();
  const race = await ElectionRace().findById(raceId).select(publicFields).lean();
  if (!race)
    return {
      context,
      race: null,
      candidates: [],
      eligible: false,
      hasVoted: false,
    };
  const event = await getElectionEvent(String(race.electionEventId));
  if (!event)
    return {
      context,
      race: null,
      candidates: [],
      eligible: false,
      hasVoted: false,
    };
  const [candidates, participation] = await Promise.all([
    getCandidatesForRace(raceId),
    RaceParticipation().findOne({ voterId: context.voter._id, raceId }).lean(),
  ]);
  return plain({
    context,
    race: {
      ...catalogueRaceView(race, event),
      id: id(race._id),
      effectiveStatus: raceStatus(race, event),
    },
    candidates,
    eligible: isVoterEligibleForRace(context.voter, race, context.verified),
    hasVoted: Boolean(participation),
  });
}

export async function submitRaceVote(raceId: string, candidateId: string) {
  const context = await getAuthenticatedVoter();
  if (!context) return { status: 401, message: "Authentication required." };
  if (!Types.ObjectId.isValid(raceId) || !Types.ObjectId.isValid(candidateId))
    return { status: 400, message: "Select a valid race and candidate." };
  const connection = await connectMongoose();
  await Promise.all([RaceParticipation().init(), AnonymousBallot().init()]);
  const hello = await connection.connection.db!.admin().command({ hello: 1 });
  const transactions = Boolean(hello.setName || hello.msg === "isdbgrid");
  const receipt = randomUUID();
  const write = async (session?: import("mongoose").ClientSession) => {
    const race = await ElectionRace()
      .findById(raceId)
      .session(session ?? null)
      .lean();
    const event = race
      ? await ElectionEvent()
          .findById(race.electionEventId)
          .session(session ?? null)
          .lean()
      : null;
    const activeSession = await connection.connection
      .db!.collection<SimulationSessionDocument>("simulation_sessions")
      .findOne({ _id: context.voter._id, expiresAt: { $gt: new Date() }, revokedAt: { $exists: false } }, { session });
    const voter = activeSession ? context.voter : null;
    const candidate = await Candidate()
      .findOne({ _id: candidateId, electionRaceId: raceId, isActive: true })
      .session(session ?? null)
      .lean();
    if (!race || !event || !voter || !isVoterEligibleForRace(voter, race))
      throw new DomainError("You are not eligible for this race.");
    if (isLockedCatalogueEvent(event) || raceStatus(race, event) !== "ongoing")
      throw new DomainError("Voting is not open for this race. Completed research elections can only be replayed.");
    if (!candidate)
      throw new DomainError("Select a valid candidate for this race.");
    if (session) {
      // Write guards conflict with concurrent event closure and voter suspension.
      await ElectionEvent().updateOne(
        { _id: event._id },
        { $inc: { voteRevision: 1 } },
        { session },
      );
      await ElectionRace().updateOne(
        { _id: race._id },
        { $inc: { voteRevision: 1 } },
        { session },
      );
    }
    if (raceStatus(race, event) !== "ongoing")
      throw new DomainError("Voting has closed.");
    await RaceParticipation().create(
      [
        {
          voterId: voter._id,
          raceId,
          ballotReceipt: receipt,
          votedAt: new Date(),
          expiresAt: context.session.expiresAt,
        },
      ],
      { session },
    );
    // The unique reservation remains on an uncertain standalone write failure.
    // Never delete it blindly: a network timeout may follow a committed ballot.
    try {
      await AnonymousBallot().create(
        [{ raceId, candidateId, receipt, submittedAt: new Date(), expiresAt: context.session.expiresAt }],
        { session },
      );
    } catch (error) {
      if (!session) {
        const stored = await AnonymousBallot()
          .findOne({ receipt, raceId })
          .select("_id")
          .lean()
          .catch(() => null);
        if (stored) return; // Idempotent confirmation after a lost acknowledgement.
        if (
          error instanceof Error &&
          ["ValidationError", "CastError"].includes(error.name)
        ) {
          await RaceParticipation().deleteOne({
            voterId: voter._id,
            raceId,
            ballotReceipt: receipt,
          });
        }
      }
      throw error;
    }
  };
  try {
    if (transactions)
      await connection.connection.transaction(async (session) => {
        await write(session);
      });
    else await write();
    return { status: 200, success: true };
  } catch (error) {
    if (error instanceof DomainError)
      return { status: 403, message: error.message };
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === 11000
    ) {
      const existing = await RaceParticipation()
        .findOne({ voterId: context.voter._id, raceId })
        .lean();
      const committed =
        existing &&
        (await AnonymousBallot().exists({ receipt: existing.ballotReceipt }));
      return {
        status: 409,
        message: committed
          ? "You have already voted in this race."
          : "A submission is pending reconciliation. Check participation before trying again.",
      };
    }
    return {
      status: 503,
      message:
        "Submission could not be confirmed. Check your participation before retrying. Contact the project administrator if it remains pending.",
    };
  }
}

export async function getRaceResults(raceId: string) {
  if (!Types.ObjectId.isValid(raceId)) return null;
  await connectMongoose();
  const cutoff = resultCutoff();
  const race = await ElectionRace().findById(raceId).select(publicFields).lean();
  const event = race
    ? await getElectionEvent(String(race.electionEventId))
    : null;
  if (!race || !event) return null;
  const now = new Date();
  const status = raceStatus(race, event, now);
  let state = resultState(race, event, now, cutoff);
  const research = isResearchEvent(event);
  if (state === "unavailable")
    return { restricted: true, status };
  const [candidates, tallies, fictionalTallies] = await Promise.all([
    Candidate()
      .find({ electionRaceId: raceId })
      .sort({ ballotPosition: 1 })
      .populate("partyId")
      .lean(),
    publicTallies(research ? [] : [race._id], cutoff),
    research || (race.isDemo && state === "published")
      ? ResearchTally().find({ raceId: new Types.ObjectId(raceId), ...(research ? { fixture: RESEARCH_NAMESPACE } : {}) }).lean()
      : Promise.resolve([]),
  ]);
  if (research) {
    if (!hasCompleteResearchTallies(candidates, fictionalTallies))
      return { restricted: true, status };
    // The v1 fixture was authored for publication at the fixed scenario date.
    // A legacy testing script may have cleared the publication flag.
    state = "published";
  }
  const isFixture = fictionalTallies.length > 0;
  const tally = new Map<string, number>(
    isFixture
      ? fictionalTallies.map((item) => [id(item.candidateId), item.votes])
      : candidates.map((candidate) => [id(candidate._id), tallies.get(race._id + ":" + candidate._id) ?? 0]),
  );
  const turnout = [...tally.values()].reduce((sum, votes) => sum + votes, 0);
  return plain({
    resultState: state,
    resultsPublished: state === "published",
    resultSource: isFixture ? "fictional_fixture" : "recorded_ballots",
    race: { ...catalogueRaceView(race, event), ...(research ? { resultsPublishedAt: new Date(RESEARCH_PUBLISHED) } : {}), id: id(race._id), effectiveStatus: status },
    turnout,
    candidates: candidates.map((candidate) => ({
      ...candidate,
      id: id(candidate._id),
      votes: tally.get(id(candidate._id)) ?? 0,
    })),
  });
}

export async function getStoredElectionResults(cutoff = resultCutoff()): Promise<PublicResultEvent[]> {
  const events = await listElectionEvents();
  const races = await ElectionRace()
    .find({
      electionEventId: { $in: events.map((event) => event.id) },
      status: { $nin: ["draft", "cancelled"] },
    })
    .select(publicFields)
    .sort({ displayOrder: 1 })
    .lean();
  const now = new Date();
  const visible = races.filter((race) => {
    const event = events.find((event) => event.id === id(race.electionEventId));
    return event && resultState(race, event, now, cutoff) !== "unavailable";
  });
  const raceIds = visible.map((race) => race._id);
  const researchEventIds = new Set(events.filter(isResearchEvent).map((event) => event.id));
  const recordedRaceIds = visible.filter((race) => !researchEventIds.has(id(race.electionEventId))).map((race) => race._id);
  const [candidates, counts, fictionalTallies] = await Promise.all([
    Candidate()
      .find({ electionRaceId: { $in: raceIds } })
      .sort({ ballotPosition: 1 })
      .populate("partyId")
      .lean(),
    publicTallies(recordedRaceIds, cutoff),
    ResearchTally().find({ raceId: { $in: raceIds } }).lean(),
  ]);
  const fictionalCounts = new Map(
    fictionalTallies.map((item) => [id(item.raceId) + ":" + id(item.candidateId), item.votes]),
  );
  const fixtureRaceIds = new Set(fictionalTallies.map((item) => id(item.raceId)));
  const visibleIds = new Set(visible.map((race) => id(race._id)));
  return plain(
    events.map((event) => ({
      ...event,
      races: races
        .filter((race) => id(race.electionEventId) === event.id)
        .map((race) => {
          let available = visibleIds.has(id(race._id));
          let state = resultState(race, event, now, cutoff);
          const research = isResearchEvent(event);
          const raceCandidates = candidates.filter((candidate) => id(candidate.electionRaceId) === id(race._id));
          const researchTallies = research ? fictionalTallies.filter((tally) =>
            id(tally.raceId) === id(race._id) && tally.fixture === RESEARCH_NAMESPACE) : [];
          if (research) {
            available = available && hasCompleteResearchTallies(raceCandidates, researchTallies);
            state = available ? "published" : "unavailable";
          }
          const isFixture = research ? available : Boolean(race.isDemo && state === "published" && fixtureRaceIds.has(id(race._id)));
          const researchCounts = new Map(researchTallies.map((row) => [id(row.candidateId), row.votes]));
          const results = available
            ? raceCandidates.map((candidate) => ({
                  ...candidate,
                  id: id(candidate._id),
                  votes:
                    (research ? researchCounts.get(id(candidate._id)) : (isFixture ? fictionalCounts : counts).get(id(race._id) + ":" + id(candidate._id))) ?? 0,
                }))
            : [];
          return {
            ...catalogueRaceView(race, event),
            ...(research && isFixture ? { resultsPublishedAt: new Date(RESEARCH_PUBLISHED) } : {}),
            id: id(race._id),
            effectiveStatus: raceStatus(race, event, now),
            resultsPublished: state === "published",
            resultState: state,
            resultSource: research && !available ? undefined : isFixture ? "fictional_fixture" : "recorded_ballots",
            turnout: available
              ? results.reduce((sum, candidate) => sum + candidate.votes, 0)
              : null,
            candidates: results,
          };
        }),
    })),
  );
}

export async function publishRaceResults(raceId: string) {
  if (!Types.ObjectId.isValid(raceId))
    throw new DomainError("Invalid race identifier.");
  return audited("results.publish", "race", raceId, async () => {
    const race = await ElectionRace().findById(raceId).lean();
    const event = race
      ? await ElectionEvent().findById(race.electionEventId).lean()
      : null;
    if (!race || !event || isLockedCatalogueEvent(event) || !canPublishResults(race, event))
      throw new DomainError(
        "Close the election and race before publishing results.",
      );
    const [participation, ballots] = await Promise.all([
      RaceParticipation().countDocuments({ raceId }),
      AnonymousBallot().countDocuments({ raceId }),
    ]);
    const unmatched = await RaceParticipation().aggregate([
      { $match: { raceId: new Types.ObjectId(raceId) } },
      {
        $lookup: {
          from: "anonymous_ballots",
          let: { receipt: "$ballotReceipt", race: "$raceId" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$receipt", "$$receipt"] },
                    { $eq: ["$raceId", "$$race"] },
                  ],
                },
              },
            },
            { $project: { _id: 1 } },
          ],
          as: "ballot",
        },
      },
      { $match: { ballot: { $size: 0 } } },
      { $limit: 1 },
    ]);
    if (unmatched.length)
      throw new DomainError(
        "Resolve unmatched participation before publication.",
      );
    if (participation !== ballots)
      throw new DomainError("Resolve pending submissions before publication.");
    return ElectionRace().findByIdAndUpdate(
      raceId,
      { resultsPublishedAt: race.resultsPublishedAt ?? new Date() },
      { returnDocument: "after" },
    );
  });
}

export async function saveElectionEvent(raw: unknown, eventId?: string) {
  await connectMongoose();
  const input = electionEventInputSchema.parse(raw);
  if (isLockedCatalogueEvent(input)) throw new DomainError("This identifier belongs to a reserved, immutable demonstration catalogue.");
  if (eventId) {
    if (!Types.ObjectId.isValid(eventId))
      throw new DomainError("Invalid election identifier.");
    const existing = await ElectionEvent().findById(eventId).lean();
    if (!existing || isLockedCatalogueEvent(existing)) throw new DomainError("This election is unavailable or locked.");
    if (["completed", "cancelled"].includes(eventStatus(existing))) throw new DomainError("A closed election cannot be reconfigured.");
    if (await ElectionRace().exists({ electionEventId: eventId }))
      throw new DomainError(
        "Events with races are locked. Use lifecycle controls or create a new event.",
      );
  }
  const data = {
    ...input,
    stateKey: normalizeGeoKey(input.state),
    localGovernmentAreaKey: normalizeGeoKey(input.localGovernmentArea),
    areaCouncilKey: normalizeGeoKey(input.areaCouncil),
  };
  return audited(
    eventId ? "election.update" : "election.create",
    "election",
    eventId ?? input.slug,
    async () =>
      eventId
        ? ElectionEvent().findByIdAndUpdate(eventId, data, {
            returnDocument: "after",
            runValidators: true,
          })
        : ElectionEvent().create(data),
  );
}

export async function saveRace(raw: unknown, raceId?: string) {
  await connectMongoose();
  const input = raceInputSchema.parse(raw);
  if (raceId && !Types.ObjectId.isValid(raceId))
    throw new DomainError("Invalid race identifier.");
  const event = await ElectionEvent().findById(input.electionEventId).lean();
  if (!event) throw new DomainError("Election event does not exist.");
  if (isLockedCatalogueEvent(event)) throw new DomainError("This demonstration catalogue is immutable.");
  if (raceId) {
    const previous = await ElectionRace().findById(raceId).lean();
    if (!previous || id(previous.electionEventId) !== input.electionEventId) throw new DomainError("A race cannot move between elections.");
    if (["completed", "cancelled"].includes(raceStatus(previous, event))) throw new DomainError("A closed race cannot be reconfigured.");
  }
  if (input.startsAt < event.startTime || input.endsAt > event.endTime)
    throw new DomainError("Race dates must be inside the election window.");
  if (
    event.localGovernmentAreaKey &&
    normalizeGeoKey(input.localGovernmentArea) !== event.localGovernmentAreaKey
  )
    throw new DomainError("Race LGA must match the event.");
  if (
    event.areaCouncilKey &&
    normalizeGeoKey(input.areaCouncil) !== event.areaCouncilKey
  )
    throw new DomainError("Race area council must match the event.");
  if (
    ["completed", "cancelled"].includes(
      eventStatus(event),
    )
  )
    throw new DomainError("A closed election cannot be reconfigured.");
  if (
    raceId &&
    eventStatus(event) === "ongoing"
  )
    throw new DomainError("An open election cannot be reconfigured.");
  if (raceId && (await RaceParticipation().exists({ raceId })))
    throw new DomainError("A race with participation cannot be reconfigured.");
  const allowed = {
    federal: ["PRESIDENT", "SENATOR", "HOUSE_OF_REPRESENTATIVES"],
    state: ["GOVERNOR", "STATE_HOUSE_OF_ASSEMBLY"],
    local: [
      "LOCAL_GOVERNMENT_CHAIRMAN",
      "AREA_COUNCIL_CHAIRMAN",
      "WARD_COUNCILLOR",
    ],
  } as const;
  const eventCategory = event.category as keyof typeof allowed;
  if (!allowed[eventCategory].includes(input.office as never))
    throw new DomainError(
      `${input.office} cannot be attached to a ${eventCategory} election event.`,
    );
  if (event.stateKey && normalizeGeoKey(input.state) !== event.stateKey)
    throw new DomainError("Race state must match the election event state.");
  const data = {
    ...input,
    electionEventId: new Types.ObjectId(input.electionEventId),
    scopeKey: raceScope(input),
    stateKey: normalizeGeoKey(input.state),
    senatorialDistrictKey: normalizeGeoKey(input.senatorialDistrict),
    federalConstituencyKey: normalizeGeoKey(input.federalConstituency),
    stateConstituencyKey: normalizeGeoKey(input.stateConstituency),
    localGovernmentAreaKey: normalizeGeoKey(input.localGovernmentArea),
    areaCouncilKey: normalizeGeoKey(input.areaCouncil),
    wardKey: normalizeGeoKey(input.ward),
  };
  return audited(
    raceId ? "race.update" : "race.create",
    "race",
    raceId ?? input.electionEventId,
    async () =>
      raceId
        ? ElectionRace().findByIdAndUpdate(raceId, data, {
            returnDocument: "after",
            runValidators: true,
          })
        : ElectionRace().create(data),
  );
}

export async function saveCandidate(raw: unknown, candidateId?: string) {
  await connectMongoose();
  const input = candidateInputSchema.parse(raw);
  if (candidateId && !Types.ObjectId.isValid(candidateId))
    throw new DomainError("Invalid candidate identifier.");
  const previous = candidateId
    ? await Candidate().findById(candidateId).lean()
    : null;
  if (previous && String(previous.electionRaceId) !== input.electionRaceId)
    throw new DomainError("A candidate cannot move between races.");
  if (await RaceParticipation().exists({ raceId: input.electionRaceId }))
    throw new DomainError(
      "Candidate configuration is locked after participation begins.",
    );
  const race = await ElectionRace().findById(input.electionRaceId);
  const party = await PoliticalParty().findById(input.partyId);
  if (!race || !party || !party.isActive)
    throw new DomainError("Candidate race or active party does not exist.");
  const event = await ElectionEvent().findById(race.electionEventId).lean();
  if (
    !event || isLockedCatalogueEvent(event) ||
    ["ongoing", "completed", "cancelled"].includes(raceStatus(race, event))
  )
    throw new DomainError("Configure candidates before voting opens.");
  const allowsMate = [
    "PRESIDENT",
    "GOVERNOR",
    "LOCAL_GOVERNMENT_CHAIRMAN",
    "AREA_COUNCIL_CHAIRMAN",
  ].includes(race.office);
  if (input.runningMate && !allowsMate)
    throw new DomainError("This office does not support a running mate.");
  const data = { ...input, electionRaceId: race._id, partyId: party._id };
  return audited(
    candidateId ? "candidate.update" : "candidate.create",
    "candidate",
    candidateId ?? input.electionRaceId,
    async () =>
      candidateId
        ? Candidate().findByIdAndUpdate(candidateId, data, {
            returnDocument: "after",
            runValidators: true,
          })
        : Candidate().create(data),
  );
}

export async function setEventStatus(eventId: string, status: string) {
  if (
    !Types.ObjectId.isValid(eventId) ||
    !["draft", "scheduled", "ongoing", "completed", "cancelled"].includes(
      status,
    )
  )
    throw new DomainError("Invalid election status or identifier.");
  return audited("election.status." + status, "election", eventId, async () => {
    const event = await ElectionEvent().findById(eventId).lean();
    if (!event) throw new DomainError("Election not found.");
    if (isLockedCatalogueEvent(event)) throw new DomainError("Closed demo and historical research elections cannot be reopened or modified.");
    const current = eventStatus(event);
    if (["completed", "cancelled"].includes(current) && status !== current)
      throw new DomainError(
        "A closed election cannot be reopened. Create a new event.",
      );
    if (current === "ongoing" && ["draft", "scheduled"].includes(status))
      throw new DomainError(
        "An open election may only be closed or cancelled.",
      );
    return ElectionEvent().findByIdAndUpdate(
      eventId,
      { status, isPublished: !["draft", "cancelled"].includes(status) },
      { returnDocument: "after" },
    );
  });
}

export async function getParticipationHistory() {
  const context = await getAuthenticatedVoter();
  if (!context) return null;
  await connectMongoose();
  const records = await RaceParticipation()
    .find({ voterId: context.voter._id })
    .sort({ votedAt: -1 })
    .lean();
  const [races, ballots] = await Promise.all([
    ElectionRace()
      .find({ _id: { $in: records.map((r) => r.raceId) } })
      .select("title")
      .lean(),
    AnonymousBallot()
      .find({ receipt: { $in: records.map((r) => r.ballotReceipt) } })
      .select("receipt -_id")
      .lean(),
  ]);
  const confirmed = new Set(ballots.map((b) => b.receipt));
  return plain(
    records.map((record) => ({
      id: String(record._id),
      title:
        races.find((r) => String(r._id) === String(record.raceId))?.title ??
        "Archived race",
      votedAt: record.votedAt,
      confirmed: confirmed.has(record.ballotReceipt),
    })),
  );
}
