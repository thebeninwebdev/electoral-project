import "server-only";
import { randomUUID } from "crypto";
import { Types } from "mongoose";
import { getSession } from "@/lib/auth/authorization";
import { connectMongoose } from "@/lib/db/mongoose";
import { candidateInputSchema, electionEventInputSchema, normalizeGeoKey, raceInputSchema, raceScope } from "@/lib/elections/domain";
import { effectiveStatus, isVoterEligibleForRace } from "@/lib/elections/race-eligibility";
import { Candidate, ElectionEvent, ElectionRace, PoliticalParty } from "@/models/election-domain";
import { AnonymousBallot, RaceParticipation } from "@/models/race-vote";
import { getVoterModel } from "@/models/voter";

const id = (value: unknown) => String(value);
const plain = <T>(value: T): T => JSON.parse(JSON.stringify(value));

export async function getAuthenticatedVoter() {
  const session = await getSession();
  if (!session) return null;
  const voter = await (await getVoterModel()).findOne({ authUserId: session.user.id });
  if (!voter) return null;
  return { session, voter, verified: voter.registrationStatus === "verified" };
}

export async function listElectionEvents(status?: string) {
  await connectMongoose();
  const events = await ElectionEvent().find({ isPublished: true }).sort({ startTime: 1 }).lean();
  const mapped = events.map((event) => ({ ...event, id: id(event._id), effectiveStatus: effectiveStatus(event.status, event.startTime, event.endTime) }));
  return plain(status ? mapped.filter((event) => event.effectiveStatus === status) : mapped);
}

export async function getElectionEvent(eventId: string) {
  if (!Types.ObjectId.isValid(eventId)) return null;
  await connectMongoose();
  const event = await ElectionEvent().findById(eventId).lean();
  return event ? plain({ ...event, id: id(event._id), effectiveStatus: effectiveStatus(event.status, event.startTime, event.endTime) }) : null;
}

export async function getRacesForEvent(eventId: string) {
  if (!Types.ObjectId.isValid(eventId)) return [];
  await connectMongoose();
  const races = await ElectionRace().find({ electionEventId: eventId }).sort({ displayOrder: 1, title: 1 }).lean();
  return plain(races.map((race) => ({ ...race, id: id(race._id), effectiveStatus: effectiveStatus(race.status, race.startsAt, race.endsAt) })));
}

export async function getCandidatesForRace(raceId: string) {
  if (!Types.ObjectId.isValid(raceId)) return [];
  await connectMongoose();
  const candidates = await Candidate().find({ electionRaceId: raceId, isActive: true }).sort({ ballotPosition: 1 }).populate("partyId").lean();
  return plain(candidates.map((candidate) => ({ ...candidate, id: id(candidate._id) })));
}

export async function getVoterElectionDashboard() {
  const context = await getAuthenticatedVoter();
  if (!context) return null;
  await connectMongoose();
  const events = await ElectionEvent().find({ isPublished: true, status: { $nin: ["draft", "cancelled"] } }).sort({ startTime: 1 }).lean();
  const eventIds = events.map((event) => event._id);
  const races = await ElectionRace().find({ electionEventId: { $in: eventIds }, status: { $nin: ["draft", "cancelled"] } }).sort({ displayOrder: 1 }).lean();
  const eligibleRaces = races.filter((race) => isVoterEligibleForRace(context.voter, race, context.verified));
  const participations = await RaceParticipation().find({ voterId: context.voter._id, raceId: { $in: eligibleRaces.map((race) => race._id) } }).lean();
  const voted = new Set(participations.map((item) => id(item.raceId)));
  const byEvent = new Map<string, typeof eligibleRaces>();
  for (const race of eligibleRaces) {
    const key = id(race.electionEventId);
    byEvent.set(key, [...(byEvent.get(key) ?? []), race]);
  }
  return plain({
    voter: context.voter,
    events: events.filter((event) => byEvent.has(id(event._id))).map((event) => ({
      ...event,
      id: id(event._id),
      effectiveStatus: effectiveStatus(event.status, event.startTime, event.endTime),
      races: (byEvent.get(id(event._id)) ?? []).map((race) => ({ ...race, id: id(race._id), hasVoted: voted.has(id(race._id)), effectiveStatus: effectiveStatus(race.status, race.startsAt, race.endsAt) })),
    })),
  });
}

export async function getVoterBallot(eventId: string) {
  const dashboard = await getVoterElectionDashboard();
  if (!dashboard) return null;
  const event = dashboard.events.find((item: { id: string }) => item.id === eventId);
  if (!event) return { ...dashboard, event: null };
  const candidates = await Candidate().find({ electionRaceId: { $in: event.races.map((race: { id: string }) => race.id) }, isActive: true }).sort({ ballotPosition: 1 }).populate("partyId").lean();
  return plain({ ...dashboard, event: { ...event, races: event.races.map((race: { id: string }) => ({ ...race, candidates: candidates.filter((candidate) => id(candidate.electionRaceId) === race.id).map((candidate) => ({ ...candidate, id: id(candidate._id) })) })) } });
}

export async function getRaceForVoter(raceId: string) {
  const context = await getAuthenticatedVoter();
  if (!context || !Types.ObjectId.isValid(raceId)) return { context, race: null, candidates: [], eligible: false, hasVoted: false };
  await connectMongoose();
  const race = await ElectionRace().findById(raceId).lean();
  if (!race) return { context, race: null, candidates: [], eligible: false, hasVoted: false };
  const [candidates, participation] = await Promise.all([
    getCandidatesForRace(raceId),
    RaceParticipation().findOne({ voterId: context.voter._id, raceId }).lean(),
  ]);
  return plain({ context, race: { ...race, id: id(race._id), effectiveStatus: effectiveStatus(race.status, race.startsAt, race.endsAt) }, candidates, eligible: isVoterEligibleForRace(context.voter, race, context.verified), hasVoted: Boolean(participation) });
}

export async function submitRaceVote(raceId: string, candidateId: string) {
  const result = await getRaceForVoter(raceId);
  if (!result.context) return { status: 401, message: "Authentication required." };
  if (!result.race) return { status: 404, message: "Race unavailable." };
  if (!result.eligible) return { status: 403, message: "You are not eligible for this race." };
  if (result.race.effectiveStatus !== "ongoing") return { status: 403, message: "Voting is not open for this race." };
  if (!Types.ObjectId.isValid(candidateId) || !result.candidates.some((candidate: { id: string }) => candidate.id === candidateId)) return { status: 400, message: "Select a valid candidate for this race." };
  const receipt = randomUUID();
  try {
    await RaceParticipation().create({ voterId: result.context.voter._id, raceId, ballotReceipt: receipt, votedAt: new Date() });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) return { status: 409, message: "You have already voted in this race." };
    throw error;
  }
  try {
    await AnonymousBallot().create({ raceId, candidateId, receipt, submittedAt: new Date() });
  } catch (error) {
    await RaceParticipation().deleteOne({ voterId: result.context.voter._id, raceId, ballotReceipt: receipt });
    throw error;
  }
  return { status: 200, success: true, receipt };
}

export async function getRaceResults(raceId: string, allowOngoing = false) {
  if (!Types.ObjectId.isValid(raceId)) return null;
  await connectMongoose();
  const race = await ElectionRace().findById(raceId).lean();
  if (!race) return null;
  const status = effectiveStatus(race.status, race.startsAt, race.endsAt);
  if (status !== "completed" && !allowOngoing) return { restricted: true, status };
  const [candidates, tallies, turnout] = await Promise.all([
    getCandidatesForRace(raceId),
    AnonymousBallot().aggregate([{ $match: { raceId: new Types.ObjectId(raceId) } }, { $group: { _id: "$candidateId", votes: { $sum: 1 } } }]),
    RaceParticipation().countDocuments({ raceId }),
  ]);
  const tally = new Map(tallies.map((item) => [id(item._id), item.votes]));
  return plain({ race: { ...race, id: id(race._id), effectiveStatus: status }, turnout, candidates: candidates.map((candidate: { id: string }) => ({ ...candidate, votes: tally.get(candidate.id) ?? 0 })) });
}


export async function getStoredElectionResults() {
  await connectMongoose();
  const events = await ElectionEvent().find({ isPublished: true, status: { $nin: ["draft", "cancelled"] } }).sort({ startTime: -1 }).lean();
  const races = await ElectionRace().find({ electionEventId: { $in: events.map((event) => event._id) }, status: { $nin: ["draft", "cancelled"] } }).sort({ displayOrder: 1, title: 1 }).lean();
  const raceIds = races.map((race) => race._id);
  const [candidates, tallies, turnout] = await Promise.all([
    Candidate().find({ electionRaceId: { $in: raceIds }, isActive: true }).sort({ ballotPosition: 1 }).populate("partyId").lean(),
    AnonymousBallot().aggregate([{ $match: { raceId: { $in: raceIds } } }, { $group: { _id: { raceId: "$raceId", candidateId: "$candidateId" }, votes: { $sum: 1 } } }]),
    RaceParticipation().aggregate([{ $match: { raceId: { $in: raceIds } } }, { $group: { _id: "$raceId", voters: { $sum: 1 } } }]),
  ]);
  const voteCounts = new Map(tallies.map((item) => [id(item._id.raceId) + ":" + id(item._id.candidateId), item.votes]));
  const turnoutCounts = new Map(turnout.map((item) => [id(item._id), item.voters]));
  return plain(events.map((event) => ({
    ...event, id: id(event._id), effectiveStatus: effectiveStatus(event.status, event.startTime, event.endTime),
    races: races.filter((race) => id(race.electionEventId) === id(event._id)).map((race) => ({
      ...race, id: id(race._id), effectiveStatus: effectiveStatus(race.status, race.startsAt, race.endsAt), turnout: turnoutCounts.get(id(race._id)) ?? 0,
      candidates: candidates.filter((candidate) => id(candidate.electionRaceId) === id(race._id)).map((candidate) => ({ ...candidate, id: id(candidate._id), votes: voteCounts.get(id(race._id) + ":" + id(candidate._id)) ?? 0 })),
    })),
  })));
}

export async function saveElectionEvent(raw: unknown, eventId?: string) {
  await connectMongoose();
  const input = electionEventInputSchema.parse(raw);
  const data = { ...input, stateKey: normalizeGeoKey(input.state), localGovernmentAreaKey: normalizeGeoKey(input.localGovernmentArea), areaCouncilKey: normalizeGeoKey(input.areaCouncil) };
  return eventId ? ElectionEvent().findByIdAndUpdate(eventId, data, { returnDocument: "after", runValidators: true }) : ElectionEvent().create(data);
}

export async function saveRace(raw: unknown, raceId?: string) {
  await connectMongoose();
  const input = raceInputSchema.parse(raw);
  const event = await ElectionEvent().findById(input.electionEventId).lean();
  if (!event) throw new Error("Election event does not exist.");
  const allowed = {
    federal: ["PRESIDENT", "SENATOR", "HOUSE_OF_REPRESENTATIVES"],
    state: ["GOVERNOR", "STATE_HOUSE_OF_ASSEMBLY"],
    local: ["LOCAL_GOVERNMENT_CHAIRMAN", "AREA_COUNCIL_CHAIRMAN", "WARD_COUNCILLOR"],
  } as const;
  const eventCategory = event.category as keyof typeof allowed;
  if (!allowed[eventCategory].includes(input.office as never)) throw new Error(`${input.office} cannot be attached to a ${eventCategory} election event.`);
  if (event.stateKey && normalizeGeoKey(input.state) !== event.stateKey) throw new Error("Race state must match the election event state.");
  const data = {
    ...input, electionEventId: new Types.ObjectId(input.electionEventId), scopeKey: raceScope(input),
    stateKey: normalizeGeoKey(input.state), senatorialDistrictKey: normalizeGeoKey(input.senatorialDistrict),
    federalConstituencyKey: normalizeGeoKey(input.federalConstituency), stateConstituencyKey: normalizeGeoKey(input.stateConstituency),
    localGovernmentAreaKey: normalizeGeoKey(input.localGovernmentArea), areaCouncilKey: normalizeGeoKey(input.areaCouncil), wardKey: normalizeGeoKey(input.ward),
  };
  return raceId ? ElectionRace().findByIdAndUpdate(raceId, data, { returnDocument: "after", runValidators: true }) : ElectionRace().create(data);
}

export async function saveCandidate(raw: unknown, candidateId?: string) {
  await connectMongoose();
  const input = candidateInputSchema.parse(raw);
  const race = await ElectionRace().findById(input.electionRaceId);
  const party = await PoliticalParty().findById(input.partyId);
  if (!race || !party) throw new Error("Candidate race or party does not exist.");
  const allowsMate = ["PRESIDENT", "GOVERNOR", "LOCAL_GOVERNMENT_CHAIRMAN", "AREA_COUNCIL_CHAIRMAN"].includes(race.office);
  if (input.runningMate && !allowsMate) throw new Error("This office does not support a running mate.");
  const data = { ...input, electionRaceId: race._id, partyId: party._id };
  return candidateId ? Candidate().findByIdAndUpdate(candidateId, data, { returnDocument: "after", runValidators: true }) : Candidate().create(data);
}

export async function setEventStatus(eventId: string, status: string) {
  if (!["draft", "scheduled", "ongoing", "completed", "cancelled"].includes(status)) throw new Error("Invalid election status.");
  await connectMongoose();
  const published = !["draft", "cancelled"].includes(status);
  await ElectionRace().updateMany({ electionEventId: eventId }, { $set: { status } });
  return ElectionEvent().findByIdAndUpdate(eventId, { status, isPublished: published }, { returnDocument: "after" });
}
