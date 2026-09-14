import { rejectCrossOrigin } from "@/lib/request-security";
import { NextResponse } from "next/server";
import { z } from "zod";
import { submitRaceVote } from "@/lib/elections/service";
const schema = z.object({ candidateId: z.string().trim().min(1) });
export async function POST(
  request: Request,
  { params }: { params: Promise<{ raceId: string }> },
) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { message: "Select a candidate." },
      { status: 400 },
    );
  const result = await submitRaceVote(
    (await params).raceId,
    parsed.data.candidateId,
  );
  return NextResponse.json(
    result.status === 200 ? { success: true } : { message: result.message },
    { status: result.status },
  );
}
