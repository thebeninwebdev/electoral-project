import "server-only";

import type { Collection } from "mongodb";

import { getDatabase } from "@/lib/db/mongodb";
import type { VoterInput } from "@/lib/voters/schema";

export type VoterDocument = VoterInput & {
  authUserId?: string;
  isDemo?: boolean;
  claimTokenHash?: string;
  activatedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  cardStatus?: "available" | "claimed" | "expired";
  cardCreatedAt?: Date;
  cardExpiresAt?: Date;
  cardClaimedAt?: Date;
  cardClaimedBy?: string;
  purgeAt?: Date;
};

let collectionPromise: Promise<Collection<VoterDocument>> | undefined;

async function initializeVoterCollection() {
  const voters = getDatabase().collection<VoterDocument>("voters");

  await Promise.all([
    voters.createIndex({ voterId: 1 }, { unique: true, name: "unique_voter_id" }),
    voters.createIndex({ email: 1 }, { unique: true, name: "unique_voter_email" }),
    voters.createIndex(
      { surname: 1, dateOfBirth: 1 },
      { name: "voter_identity_lookup" },
    ),
    voters.createIndex(
      { authUserId: 1 },
      { unique: true, sparse: true, name: "unique_auth_user" },
    ),
    voters.createIndex({ status: 1 }, { name: "voter_status" }),
    voters.createIndex({ cardStatus: 1, cardExpiresAt: 1 }, { name: "voter_card_expiration" }),
    voters.createIndex({ purgeAt: 1 }, { expireAfterSeconds: 0, name: "voter_card_purge" }),
  ]);

  return voters;
}

/**
 * Returns the indexed MongoDB collection used as the electoral voter model.
 * Initialization is cached so indexes are checked only once per server process.
 */
export function getVoterModel(): Promise<Collection<VoterDocument>> {
  collectionPromise ??= initializeVoterCollection();
  return collectionPromise;
}
