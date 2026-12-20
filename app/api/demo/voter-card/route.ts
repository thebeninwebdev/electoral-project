import { z } from "zod";
import { NextResponse } from "next/server";
import { demoCardIssueAllowed, listDemoGeography, validateDemoLocation } from "@/lib/voters/demo-card";
import { allowActivation, rejectCrossOrigin } from "@/lib/request-security";
import { createSimulationSession, publicSimulationSession } from "@/lib/simulation/session";

const schema = z.object({ state: z.string().trim().max(80).optional(), lga: z.string().trim().max(120).optional() });
export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ message: "Select a valid electoral jurisdiction." }, { status: 400 });
  if (!(await allowActivation("demo-card:" + demoCardIssueAllowed(request)))) return NextResponse.json({ message: "Too many cards requested. Try again later." }, { status: 429 });
  try {
    const locations = listDemoGeography();
    const fallback = locations[Math.floor(Math.random() * locations.length)];
    const state = input.data.state || fallback.state;
    const lga = input.data.lga || fallback.councils[Math.floor(Math.random() * fallback.councils.length)];
    if (!validateDemoLocation(state, lga)) return NextResponse.json({ message: "The selected local government does not belong to that state." }, { status: 400 });
    const { session, restored } = await createSimulationSession(state, lga);
    return NextResponse.json({ success: true, restored, card: publicSimulationSession(session) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ message: "The card could not be issued. Try again." }, { status: 503 });
  }
}
