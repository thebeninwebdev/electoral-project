import { rejectCrossOrigin } from "@/lib/request-security";
import { safeError } from "@/lib/api-error";
import { MongoServerError } from "mongodb";
import { NextResponse } from "next/server";

import { deleteVoter, upsertVoter } from "@/lib/voters/repository";
import { requireAdmin } from "@/lib/auth/authorization";
import { voterInputSchema } from "@/lib/voters/schema";

export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  if (!(await requireAdmin())) {
    return NextResponse.json(
      { message: "Administrator access is required." },
      { status: 403 },
    );
  }

  const parsed = voterInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      {
        message: "Review the highlighted voter information.",
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const voter = await upsertVoter(parsed.data);
    return NextResponse.json({ voter });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      return NextResponse.json(
        { message: "That email or Voter ID is already in use." },
        { status: 409 },
      );
    }
    return NextResponse.json({ message: safeError(error) }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  if (!(await requireAdmin())) {
    return NextResponse.json(
      { message: "Administrator access is required." },
      { status: 403 },
    );
  }

  const id = new URL(request.url).searchParams.get("id");
  if (!id)
    return NextResponse.json(
      { message: "A voter record ID is required." },
      { status: 400 },
    );

  const deleted = await deleteVoter(id);
  return deleted
    ? NextResponse.json({ success: true })
    : NextResponse.json(
        { message: "Activated or missing voter records cannot be deleted." },
        { status: 409 },
      );
}
