import { rejectCrossOrigin } from "@/lib/request-security";
import { audited } from "@/lib/audit";
import { safeError } from "@/lib/api-error";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/authorization";
import { connectMongoose } from "@/lib/db/mongoose";
import { PoliticalParty } from "@/models/election-domain";
const schema = z.object({
  name: z.string().trim().min(2),
  abbreviation: z.string().trim().min(2).max(12),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  logo: z.string().trim().default(""),
  isActive: z.boolean().default(true),
});
export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  if (!(await requireAdmin()))
    return NextResponse.json(
      { message: "Administrator access is required." },
      { status: 403 },
    );
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { message: "Invalid party data." },
      { status: 400 },
    );
  await connectMongoose();
  try {
    const party = await audited(
      "party.save",
      "party",
      parsed.data.abbreviation.toUpperCase(),
      async () =>
        PoliticalParty().findOneAndUpdate(
          { abbreviation: parsed.data.abbreviation.toUpperCase() },
          { $set: parsed.data },
          { upsert: true, returnDocument: "after", runValidators: true },
        ),
    );
    return NextResponse.json({ party }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ message: safeError(error) }, { status: 400 });
  }
}
