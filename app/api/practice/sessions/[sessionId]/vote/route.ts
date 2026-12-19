import { z } from "zod";
import { submitPracticeBallot } from "@/lib/practice/service";
import { rejectCrossOrigin } from "@/lib/request-security";
const schema = z.object({ candidateId: z.string().regex(/^[0-9a-f]{24}$/i) });
export async function POST(request: Request, { params }: { params: Promise<{ sessionId: string }> }) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ message: "Choose an eligible candidate." }, { status: 400 });
  const result = await submitPracticeBallot((await params).sessionId, parsed.data.candidateId);
  return Response.json(result, { status: result.status, headers: { "Cache-Control": "no-store" } });
}
