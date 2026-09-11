import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/authorization";
import { saveCandidate } from "@/lib/elections/service";
export async function PATCH(request: Request, { params }: { params: Promise<{ candidateId: string }> }) {
  if (!(await requireAdmin())) return NextResponse.json({ message: "Administrator access is required." }, { status: 403 });
  try { return NextResponse.json({ candidate: await saveCandidate(await request.json(), (await params).candidateId) }); }
  catch (error) { return NextResponse.json({ message: error instanceof Error ? error.message : "Invalid candidate." }, { status: 400 }); }
}
