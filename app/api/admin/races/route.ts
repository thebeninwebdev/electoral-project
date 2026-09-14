import { rejectCrossOrigin } from "@/lib/request-security";
import { safeError } from "@/lib/api-error";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/authorization";
import { saveRace } from "@/lib/elections/service";
export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  if (!(await requireAdmin()))
    return NextResponse.json(
      { message: "Administrator access is required." },
      { status: 403 },
    );
  try {
    return NextResponse.json(
      { race: await saveRace(await request.json()) },
      { status: 201 },
    );
  } catch (error) {
    return NextResponse.json({ message: safeError(error) }, { status: 400 });
  }
}
