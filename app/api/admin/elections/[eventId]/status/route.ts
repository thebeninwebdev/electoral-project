import { rejectCrossOrigin } from "@/lib/request-security";
import { safeError } from "@/lib/api-error";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/authorization";
import { setEventStatus } from "@/lib/elections/service";
const schema = z.object({
  status: z.enum(["draft", "scheduled", "ongoing", "completed", "cancelled"]),
});
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  if (!(await requireAdmin()))
    return NextResponse.json(
      { message: "Administrator access is required." },
      { status: 403 },
    );
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ message: "Invalid status." }, { status: 400 });
  try {
    return NextResponse.json({
      event: await setEventStatus((await params).eventId, parsed.data.status),
    });
  } catch (error) {
    return NextResponse.json({ message: safeError(error) }, { status: 400 });
  }
}
