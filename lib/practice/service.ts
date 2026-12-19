import "server-only";

import { ObjectId, MongoServerError } from "mongodb";
import { getDatabase } from "@/lib/db/mongodb";
import { getRaceForVoter } from "@/lib/elections/service";

type PracticeSession = {
  _id: ObjectId; voterId: ObjectId; raceId: ObjectId;
  createdAt: Date; expiresAt: Date;
};
type PracticeBallot = {
  sessionId: ObjectId; candidateId: ObjectId;
  raceId: ObjectId; submittedAt: Date; expiresAt: Date;
};
const duration = 24 * 60 * 60 * 1000;

async function collections() {
  const sessions = getDatabase().collection<PracticeSession>("practice_sessions");
  const ballots = getDatabase().collection<PracticeBallot>("practice_ballots");
  await Promise.all([
    sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ballots.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ballots.createIndex({ sessionId: 1 }, { unique: true, name: "one_practice_ballot_per_session" }),
  ]);
  return { sessions, ballots };
}
async function authorizeRace(raceId: string) {
  if (!ObjectId.isValid(raceId)) return null;
  const view = await getRaceForVoter(raceId);
  if (!view.context?.voter?.isDemo || !view.race?.isDemo ||
      !view.eligible || view.race.effectiveStatus !== "completed") return null;
  return view;
}
export async function startPractice(raceId: string) {
  const race = await authorizeRace(raceId);
  if (!race) return { status: 403, message: "This completed demonstration election is not available to your voter profile." };
  const { sessions } = await collections();
  const now = new Date();
  const result = await sessions.insertOne({
    voterId: race.context!.voter._id, raceId: new ObjectId(raceId),
    createdAt: now, expiresAt: new Date(now.getTime() + duration),
  } as PracticeSession);
  return { status: 200, sessionId: String(result.insertedId), raceId };
}
async function findSession(sessionId: string) {
  if (!ObjectId.isValid(sessionId)) return null;
  const { sessions, ballots } = await collections();
  const session = await sessions.findOne({ _id: new ObjectId(sessionId), expiresAt: { $gt: new Date() } });
  if (!session) return null;
  const view = await authorizeRace(String(session.raceId));
  if (!view || String(view.context!.voter._id) !== String(session.voterId)) return null;
  return { session, ballots, view };
}
export async function getPracticeResult(sessionId: string) {
  const state = await findSession(sessionId);
  if (!state) return { status: 404, message: "Practice session expired or unavailable." };
  const cast = await state.ballots.findOne({ sessionId: state.session._id });
  return {
    status: 200, sessionId, raceId: String(state.session.raceId),
    expiresAt: state.session.expiresAt.toISOString(),
    total: cast ? 1 : 0,
    candidates: state.view.candidates.map((candidate: { id: string; fullName: string }) => ({
      id: candidate.id, name: candidate.fullName,
      votes: cast && String(cast.candidateId) === candidate.id ? 1 : 0,
    })),
  };
}
export async function submitPracticeBallot(sessionId: string, candidateId: string) {
  const state = await findSession(sessionId);
  if (!state) return { status: 404, message: "Practice session expired or unavailable." };
  const selected = state.view.candidates.some((candidate: { id: string }) => candidate.id === candidateId);
  if (!selected || !ObjectId.isValid(candidateId))
    return { status: 400, message: "Select a candidate from this election." };
  try {
    await state.ballots.insertOne({
      sessionId: state.session._id, raceId: state.session.raceId,
      candidateId: new ObjectId(candidateId), submittedAt: new Date(),
      expiresAt: state.session.expiresAt,
    });
    return { status: 200, success: true };
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000)
      return { status: 409, message: "You have already voted in this practice session. Start a new replay to try again." };
    return { status: 503, message: "Practice vote could not be confirmed. Check the replay tally before retrying." };
  }
}
