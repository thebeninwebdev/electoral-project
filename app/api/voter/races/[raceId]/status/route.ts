import { getRaceForVoter } from "@/lib/elections/service";

export const dynamic = "force-dynamic";
export async function GET(_request: Request, { params }: { params: Promise<{ raceId: string }> }) {
  const result = await getRaceForVoter((await params).raceId);
  if (!result.context) return Response.json({ message: "Session expired." }, { status: 401 });
  return Response.json({ recorded: result.hasVoted, electionStatus: result.race?.effectiveStatus || "unavailable" }, { headers: { "Cache-Control": "no-store" } });
}
