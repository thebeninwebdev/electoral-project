import "server-only";
import { audited } from "@/lib/audit";
import { DomainError } from "@/lib/api-error";

import { ObjectId, type WithId } from "mongodb";

import {
  getVoterFullName,
  normalizeVoterInput,
  type VoterInput,
  type VoterRecord,
} from "@/lib/voters/schema";
import { getVoterModel, type VoterDocument } from "@/models/voter";

function serialize(record: WithId<VoterDocument>): VoterRecord {
  const { _id, activatedAt, createdAt, updatedAt, ...voter } = record;
  return {
    ...voter,
    id: _id.toHexString(),
    activatedAt: activatedAt?.toISOString(),
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  };
}

export async function listVoters(): Promise<VoterRecord[]> {
  const records = await (await getVoterModel())
    .find()
    .sort({ updatedAt: -1 })
    .limit(250)
    .toArray();
  return records.map(serialize);
}

export async function upsertVoter(input: VoterInput): Promise<VoterRecord> {
  const voter = normalizeVoterInput(input);
  const now = new Date();
  const existing = await (
    await getVoterModel()
  ).findOne({ voterId: voter.voterId });
  if (existing?.authUserId && existing.email !== voter.email)
    throw new DomainError(
      "An activated account email cannot be changed through the register.",
    );
  voter.registrationStatus = existing?.registrationStatus ?? "unverified";
  const result = await audited(
    "voter.save",
    "voter",
    existing?._id.toHexString() ?? voter.voterId,
    async () =>
      (await getVoterModel()).findOneAndUpdate(
        { voterId: voter.voterId },
        {
          $set: { ...voter, updatedAt: now },
          $setOnInsert: { createdAt: now },
        },
        { upsert: true, returnDocument: "after" },
      ),
  );

  if (!result) throw new Error("The voter record could not be saved.");
  return serialize(result);
}

export async function deleteVoter(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;
  const result = await audited("voter.delete", "voter", id, async () =>
    (await getVoterModel()).deleteOne({
      _id: new ObjectId(id),
      authUserId: { $exists: false },
    }),
  );
  return result.deletedCount === 1;
}

export async function findRegistrationMatch(input: {
  voterId: string;
  surname: string;
  dateOfBirth: string;
  email: string;
}) {
  return (await getVoterModel()).findOne({
    voterId: input.voterId.trim().toUpperCase(),
    surname: {
      $regex: `^${input.surname.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
      $options: "i",
    },
    dateOfBirth: input.dateOfBirth,
    email: input.email.trim().toLowerCase(),
  });
}

export async function findRegistrationMatchByFullName(
  voterId: string,
  fullName: string,
) {
  const voter = await (
    await getVoterModel()
  ).findOne({
    voterId: voterId.trim().toUpperCase(),
  });
  if (!voter) return null;

  const normalizeNameParts = (value: string) =>
    value
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase()
      .replace(/[^a-z0-9\s'-]/g, " ")
      .split(/\s+/)
      .map((part) => part.replace(/['-]/g, ""))
      .filter(Boolean)
      .sort();

  const registeredName = normalizeNameParts(getVoterFullName(voter));
  const suppliedName = normalizeNameParts(fullName);
  const namesMatch =
    registeredName.length === suppliedName.length &&
    registeredName.every((part, index) => part === suppliedName[index]);

  return namesMatch ? voter : null;
}

export async function linkVoterToUser(voterId: string, userId: string) {
  const now = new Date();
  const result = await (
    await getVoterModel()
  ).updateOne(
    {
      voterId: voterId.toUpperCase(),
      status: "active",
      authUserId: { $exists: false },
      $or: [{ cardStatus: { $exists: false } }, { cardStatus: "available", cardExpiresAt: { $gt: now } }],
    },
    {
      $set: {
        authUserId: userId,
        registrationStatus: "verified",
        activatedAt: new Date(),
        cardStatus: "claimed",
        cardClaimedAt: now,
        cardClaimedBy: userId,
        updatedAt: new Date(),
      },
      $unset: { purgeAt: "" },
    },
  );
  if (result.modifiedCount !== 1)
    throw new DomainError(
      "This record cannot be activated. Contact the project administrator.",
    );
}
