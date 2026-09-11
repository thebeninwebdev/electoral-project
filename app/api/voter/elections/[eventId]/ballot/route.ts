import { NextResponse } from "next/server";
import { getVoterBallot } from "@/lib/elections/service";
export async function GET(_request: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const ballot = await getVoterBallot((await params).eventId);
  if (!ballot) return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  if (!ballot.event) return NextResponse.json({ message: "No eligible races in this event." }, { status: 404 });
  return NextResponse.json(ballot);
}
