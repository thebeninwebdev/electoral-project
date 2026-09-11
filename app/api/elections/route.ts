import { NextResponse } from "next/server";
import { listElectionEvents } from "@/lib/elections/service";
export async function GET(request: Request) {
  const status = new URL(request.url).searchParams.get("status") ?? undefined;
  if (status && !["ongoing", "scheduled", "completed"].includes(status)) return NextResponse.json({ message: "Invalid status filter." }, { status: 400 });
  return NextResponse.json({ events: await listElectionEvents(status) });
}
