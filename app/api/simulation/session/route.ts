import { NextResponse } from "next/server";
import { endSimulationSession, getSimulationSession, publicSimulationSession } from "@/lib/simulation/session";
import { rejectCrossOrigin } from "@/lib/request-security";
export const dynamic = "force-dynamic";
export async function GET() { const session = await getSimulationSession(); return NextResponse.json(session ? { active: true, card: publicSimulationSession(session) } : { active: false }, { headers: { "Cache-Control": "no-store" } }); }
export async function DELETE(request: Request) { const blocked = rejectCrossOrigin(request); if (blocked) return blocked; await endSimulationSession(); return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } }); }
