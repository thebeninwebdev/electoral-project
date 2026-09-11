import "server-only";

import type { Collection, ObjectId } from "mongodb";
import { getDatabase } from "@/lib/db/mongodb";

export type VoterParticipationDocument = { _id?: ObjectId; voterId: ObjectId; electionId: ObjectId; ballotId: string; votedAt: Date };
export type BallotDocument = { _id?: ObjectId; electionId: ObjectId; candidateId: string; receipt: string; submittedAt: Date };

let participationPromise: Promise<Collection<VoterParticipationDocument>> | undefined;
export function getVoterParticipationModel() {
  participationPromise ??= (async () => {
    const collection = getDatabase().collection<VoterParticipationDocument>("voter_participation");
    await collection.createIndex({ voterId: 1, electionId: 1 }, { unique: true, name: "one_vote_per_voter_election" });
    return collection;
  })();
  return participationPromise;
}

let ballotPromise: Promise<Collection<BallotDocument>> | undefined;
export function getBallotModel() {
  ballotPromise ??= (async () => {
    const collection = getDatabase().collection<BallotDocument>("ballots");
    await collection.createIndex({ receipt: 1 }, { unique: true, name: "unique_ballot_receipt" });
    await collection.createIndex({ electionId: 1, candidateId: 1 }, { name: "election_tally" });
    return collection;
  })();
  return ballotPromise;
}
