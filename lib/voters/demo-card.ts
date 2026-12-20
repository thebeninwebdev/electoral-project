import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { getVoterModel, type VoterDocument } from "@/models/voter";
import { normalizeVoterInput } from "@/lib/voters/schema";
import geography from "@/data/nigeria-states-lgas.json";

type Geography = Record<string, string[]>;
const places: Geography = geography;
const given = ["Amara", "Amina", "Bisi", "Chika", "Dayo", "Efe", "Femi", "Hadiza", "Ibrahim", "Ijeoma", "Kehinde", "Musa", "Ngozi", "Oluchi", "Sadiq", "Tari", "Uche", "Zainab"];
const family = ["Adeyemi", "Afolayan", "Balogun", "Bello", "Eze", "Garba", "Igbinovia", "Lawal", "Mohammed", "Nwosu", "Obi", "Okafor", "Okoro", "Osagie", "Sani", "Umar"];
const claimHash = (secret: string) => createHash("sha256").update(secret, "utf8").digest();
export function verifyDemoVoterClaim(voter: Pick<VoterDocument, "isDemo" | "claimTokenHash">, supplied: unknown) {
  if (!voter.isDemo) return true;
  if (!voter.claimTokenHash || typeof supplied !== "string" || supplied.length < 32 || supplied.length > 160) return false;
  const expected = Buffer.from(voter.claimTokenHash, "hex");
  const actual = claimHash(supplied);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
export function listDemoGeography() {
  return Object.entries(places).map(([state, lgAs]) => ({
    state: state === "Federal Capital Territory" ? "FCT" : state,
    councils: lgAs.map((name) => state === "Federal Capital Territory" && name === "Municipal" ? "Abuja Municipal" : name),
  }));
}
export function validateDemoLocation(state: string, council: string) {
  const source = state === "FCT" ? "Federal Capital Territory" : state;
  const expected = council === "Abuja Municipal" && state === "FCT" ? "Municipal" : council;
  return Boolean(places[source]?.includes(expected));
}
export async function createDemoCard(input: { firstName: string; middleName?: string; surname: string }) {
  const firstName = input.firstName.trim().replace(/\s+/g, " ");
  const middleName = input.middleName?.trim().replace(/\s+/g, " ") || "";
  const surname = input.surname.trim().replace(/\s+/g, " ");
  const voterId = "SIM-" + new Date().getUTCFullYear() + "-" + randomBytes(6).toString("hex").toUpperCase();
  const claimToken = randomBytes(32).toString("base64url");
  const voter = normalizeVoterInput({
    voterId, firstName, surname, middleName,
    dateOfBirth: "1997-06-15",
    email: voterId.toLowerCase() + "@example.com",
    phoneNumber: "",
    state: "Academic simulation",
    lga: "Simulation register",
    areaCouncil: undefined,
    pollingUnit: "Fictional research polling unit",
    ward: "",
    senatorialDistrict: "",
    federalConstituency: "",
    stateConstituency: "",
    status: "active",
    registrationStatus: "unverified",
    isEligible: true,
    isDemo: true,
  });
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  await (await getVoterModel()).insertOne({
    ...voter,
    cardStatus: "available",
    cardCreatedAt: now,
    cardExpiresAt: expiresAt,
    purgeAt: new Date(expiresAt.getTime() + 7 * 24 * 60 * 60 * 1000),
    claimTokenHash: claimHash(claimToken).toString("hex"),
    createdAt: now, updatedAt: now,
  });
  return { voterId, firstName, middleName, surname, fullName: [firstName, middleName, surname].filter(Boolean).join(" "), issuedAt: now.toISOString(), expiresAt: expiresAt.toISOString(), claimToken };
}
export function demoCardIssueAllowed(request: Request) {
  // Network throttling is further provided by the edge/host. Never use this alone as a national identity proof.
  const header = request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0] || "unknown";
  return header.slice(0, 100);
}
