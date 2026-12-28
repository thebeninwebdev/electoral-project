import { NextResponse } from "next/server";
import { getRaceResults } from "@/lib/elections/service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ raceId: string }> },
) {
  const results = await getRaceResults((await params).raceId);
  if (!results)
    return NextResponse.json({ message: "Race not found." }, { status: 404 });
  return NextResponse.json(results, { headers: { "Cache-Control": "no-store" } });
}
