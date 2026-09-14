import { rejectCrossOrigin } from "@/lib/request-security";
import { safeError } from "@/lib/api-error";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/authorization";
import { saveCandidate } from "@/lib/elections/service";
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ candidateId: string }> },
) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  if (!(await requireAdmin()))
    return NextResponse.json(
      { message: "Administrator access is required." },
      { status: 403 },
    );
  try {
    return NextResponse.json({
      candidate: await saveCandidate(
        await request.json(),
        (await params).candidateId,
      ),
    });
  } catch (error) {
    return NextResponse.json({ message: safeError(error) }, { status: 400 });
  }
}
