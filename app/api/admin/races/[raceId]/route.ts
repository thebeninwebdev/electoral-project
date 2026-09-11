import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/authorization";
import { saveRace } from "@/lib/elections/service";
export async function PATCH(request: Request, { params }: { params: Promise<{ raceId: string }> }) {
  if (!(await requireAdmin())) return NextResponse.json({ message: "Administrator access is required." }, { status: 403 });
  try { return NextResponse.json({ race: await saveRace(await request.json(), (await params).raceId) }); }
  catch (error) { return NextResponse.json({ message: error instanceof Error ? error.message : "Invalid race." }, { status: 400 }); }
}
