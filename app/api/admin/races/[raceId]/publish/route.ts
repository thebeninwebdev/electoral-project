import { rejectCrossOrigin } from "@/lib/request-security";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/authorization";
import { publishRaceResults } from "@/lib/elections/service";
import { safeError } from "@/lib/api-error";
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ raceId: string }> },
) {
  const blocked = rejectCrossOrigin(_request);
  if (blocked) return blocked;
  if (!(await requireAdmin()))
    return NextResponse.json(
      { message: "Administrator access is required." },
      { status: 403 },
    );
  try {
    return NextResponse.json({
      race: await publishRaceResults((await params).raceId),
    });
  } catch (error) {
    return NextResponse.json({ message: safeError(error) }, { status: 400 });
  }
}
