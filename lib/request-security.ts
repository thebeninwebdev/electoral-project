import "server-only";
import { createHash } from "crypto";
import { getDatabase } from "@/lib/db/mongodb";
export function rejectCrossOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const trusted = new URL(process.env.BETTER_AUTH_URL ?? request.url).origin;
  return (origin && origin !== trusted) ||
    request.headers.get("sec-fetch-site") === "cross-site"
    ? Response.json(
        { message: "Cross-origin requests are not permitted." },
        { status: 403 },
      )
    : null;
}
export async function allowActivation(key: string) {
  const now = Date.now(),
    window = 15 * 60 * 1000;
  const digest = createHash("sha256")
    .update(key.trim().toUpperCase())
    .digest("hex");
  const collection = getDatabase().collection<{
    _id: string;
    count: number;
    expiresAt: Date;
  }>("activation_rate_limits");
  await collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  const record = await collection.findOneAndUpdate(
    { _id: digest + ":" + Math.floor(now / window) },
    {
      $inc: { count: 1 },
      $setOnInsert: { expiresAt: new Date(now + 2 * window) },
    },
    { upsert: true, returnDocument: "after" },
  );
  return Boolean(record && record.count <= 8);
}
