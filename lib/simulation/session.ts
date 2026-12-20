import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { getSimulationSessionCollection, type SimulationSessionDocument } from "@/models/simulation-session";
export const SIMULATION_COOKIE = "electoral_simulation";
export const SIMULATION_LIFETIME_MS = 24 * 60 * 60 * 1000;
const hashToken = (token: string) => createHash("sha256").update(token, "utf8").digest("hex");
export async function getSimulationSession(): Promise<SimulationSessionDocument | null> {
  const token = (await cookies()).get(SIMULATION_COOKIE)?.value;
  if (!token || token.length < 40 || token.length > 200) return null;
  return (await getSimulationSessionCollection()).findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() }, revokedAt: { $exists: false } });
}
export async function createSimulationSession(state: string, lga: string) {
  const existing = await getSimulationSession();
  if (existing) return { session: existing, restored: true };
  const token = randomBytes(32).toString("base64url"), now = new Date(), expiresAt = new Date(Date.now() + SIMULATION_LIFETIME_MS);
  const document: SimulationSessionDocument = { tokenHash: hashToken(token), simulationVoterId: `DEMO-${randomBytes(4).toString("hex").toUpperCase()}`, state, lga, createdAt: now, expiresAt };
  const result = await (await getSimulationSessionCollection()).insertOne(document);
  const session = { ...document, _id: result.insertedId };
  (await cookies()).set(SIMULATION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", expires: expiresAt });
  return { session, restored: false };
}
export async function endSimulationSession() {
  const cookieStore = await cookies(), token = cookieStore.get(SIMULATION_COOKIE)?.value;
  if (token) await (await getSimulationSessionCollection()).updateOne({ tokenHash: hashToken(token), revokedAt: { $exists: false } }, { $set: { revokedAt: new Date() } });
  cookieStore.set(SIMULATION_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", expires: new Date(0) });
}
export function publicSimulationSession(session: SimulationSessionDocument) { return { voterId: session.simulationVoterId, issuedAt: session.createdAt.toISOString(), expiresAt: session.expiresAt.toISOString(), state: session.state, lga: session.lga }; }
