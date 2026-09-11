import { NextResponse } from "next/server";
import { getRacesForEvent } from "@/lib/elections/service";
export async function GET(_request: Request, { params }: { params: Promise<{ eventId: string }> }) {
  return NextResponse.json({ races: await getRacesForEvent((await params).eventId) });
}
