import "server-only";

import type { Collection, ObjectId } from "mongodb";
import { getDatabase } from "@/lib/db/mongodb";

export const electionTypes = ["presidential", "governorship", "senatorial", "house_of_representatives", "state_house_of_assembly", "lga_chairmanship", "councillorship"] as const;
export type ElectionType = (typeof electionTypes)[number];

export type ElectionDocument = {
  _id?: ObjectId;
  title: string;
  type: ElectionType;
  status: "draft" | "published" | "cancelled";
  startsAt: Date;
  endsAt: Date;
  state?: string;
  lga?: string;
  ward?: string;
  senatorialDistrict?: string;
  federalConstituency?: string;
  stateConstituency?: string;
  candidates: Array<{ id: string; name: string; party: string }>;
  createdAt: Date;
  updatedAt: Date;
};

let promise: Promise<Collection<ElectionDocument>> | undefined;
export function getElectionModel() {
  promise ??= (async () => {
    const collection = getDatabase().collection<ElectionDocument>("elections");
    await collection.createIndex({ status: 1, startsAt: 1, endsAt: 1 }, { name: "election_schedule" });
    return collection;
  })();
  return promise;
}
