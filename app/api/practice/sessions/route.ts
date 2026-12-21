import { z } from "zod";
import { startPractice } from "@/lib/practice/service";
import { rejectCrossOrigin } from "@/lib/request-security";

const schema = z.object({
  raceId: z.string().regex(/^[0-9a-f]{24}$/i),
  idempotencyKey: z.string().uuid(),
});
export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ message: "Invalid election selection." }, { status: 400 });
  const result = await startPractice(parsed.data.raceId, parsed.data.idempotencyKey);
  return Response.json(result, { status: result.status, headers: { "Cache-Control": "no-store" } });
}
