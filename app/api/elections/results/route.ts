import { NextResponse } from "next/server";
import { getStoredElectionResults } from "@/lib/elections/service";
export const dynamic = "force-dynamic";
export async function GET() {
 try {
  const data = await getStoredElectionResults();
  const events = data.map(event => ({
   id: event.id, slug: event.slug, title: event.title, effectiveStatus: event.effectiveStatus, isDemo: event.isDemo,
   races: event.races.map(race => ({
    id: race.id, title: race.title, effectiveStatus: race.effectiveStatus,
    resultState: race.resultState, resultSource: race.resultSource, turnout: race.turnout,
    candidates: race.candidates.map(candidate => ({id:candidate.id, fullName:candidate.fullName, votes:candidate.votes})),
   })),
  }));
  return NextResponse.json({events, updatedAt:new Date().toISOString()}, {headers:{"Cache-Control":"no-store"}});
 } catch {
  return NextResponse.json({message:"Election counts are temporarily unavailable."}, {status:503,headers:{"Cache-Control":"no-store"}});
 }
}
