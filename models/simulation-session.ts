import type { Collection, ObjectId } from "mongodb";
import { getDatabase } from "@/lib/db/mongodb";
export type SimulationSessionDocument = { _id?: ObjectId; tokenHash: string; simulationVoterId: string; state: string; lga: string; createdAt: Date; expiresAt: Date; revokedAt?: Date };
let collectionPromise: Promise<Collection<SimulationSessionDocument>> | undefined;
export function getSimulationSessionCollection() {
  collectionPromise ??= (async () => {
    const collection = getDatabase().collection<SimulationSessionDocument>("simulation_sessions");
    await Promise.all([
      collection.createIndex({ tokenHash: 1 }, { unique: true, name: "unique_simulation_token" }),
      collection.createIndex({ simulationVoterId: 1 }, { unique: true, name: "unique_simulation_voter_id" }),
      collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: "expire_simulation_sessions" }),
    ]);
    return collection;
  })();
  return collectionPromise;
}
