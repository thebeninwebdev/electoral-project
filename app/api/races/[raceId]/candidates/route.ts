import { NextResponse } from "next/server";
import { getCandidatesForRace } from "@/lib/elections/service";
export async function GET(_request: Request, { params }: { params: Promise<{ raceId: string }> }) {
  return NextResponse.json({ candidates: await getCandidatesForRace((await params).raceId) });
}
