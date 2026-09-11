import { NextResponse } from "next/server";
import { getVoterElectionDashboard } from "@/lib/elections/service";
export async function GET() {
  const dashboard = await getVoterElectionDashboard();
  return dashboard ? NextResponse.json(dashboard) : NextResponse.json({ message: "Authentication and voter registration are required." }, { status: 401 });
}
