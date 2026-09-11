import { NextResponse } from "next/server";
import { getElectionEvent } from "@/lib/elections/service";
export async function GET(_request: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const event = await getElectionEvent((await params).eventId);
  return event ? NextResponse.json({ event }) : NextResponse.json({ message: "Election event not found." }, { status: 404 });
}
