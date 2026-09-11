import "server-only";

import { ObjectId } from "mongodb";
import { getSession } from "@/lib/auth/authorization";
import { isVoterEligibleForElection } from "@/lib/elections/eligibility";
import { getElectionModel } from "@/models/election";
import { getVoterModel } from "@/models/voter";
import { getVoterParticipationModel } from "@/models/voter-participation";

export async function getAuthenticatedVoter() {
  const session = await getSession();
  if (!session) return null;
  const voter = await (await getVoterModel()).findOne({ authUserId: session.user.id });
  if (!voter) return null;
  return { session, voter, emailVerified: session.user.emailVerified === true };
}

export async function listEligibleElections() {
  const context = await getAuthenticatedVoter();
  if (!context) return null;
  const elections = await (await getElectionModel()).find({ status: "published" }).sort({ startsAt: 1 }).toArray();
  const eligible = elections.filter((e) => isVoterEligibleForElection(context.voter, e, context.emailVerified));
  const ids = eligible.map((e) => e._id!);
  const voted = await (await getVoterParticipationModel()).find({ voterId: context.voter._id, electionId: { $in: ids } }).project({ electionId: 1 }).toArray();
  const votedIds = new Set(voted.map((item) => item.electionId.toHexString()));
  return { ...context, elections: eligible, votedIds };
}

export async function getElectionForVoter(id: string) {
  const context = await getAuthenticatedVoter();
  if (!context || !ObjectId.isValid(id)) return { context, election: null, eligible: false, hasVoted: false };
  const election = await (await getElectionModel()).findOne({ _id: new ObjectId(id) });
  const eligible = Boolean(election && isVoterEligibleForElection(context.voter, election, context.emailVerified));
  const participation = election ? await (await getVoterParticipationModel()).findOne({ voterId: context.voter._id, electionId: election._id }) : null;
  return { context, election, eligible, hasVoted: Boolean(participation) };
}
