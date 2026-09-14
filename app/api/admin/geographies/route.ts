import { z } from "zod";
import { requireAdmin } from "@/lib/auth/authorization";
import { audited } from "@/lib/audit";
import { safeError, DomainError } from "@/lib/api-error";
import { ElectionGeography, geographicLevels } from "@/models/election-domain";
import { rejectCrossOrigin } from "@/lib/request-security";
const schema = z.object({
  key: z
    .string()
    .trim()
    .min(2)
    .max(160)
    .regex(/^[a-z0-9:-]+$/),
  name: z.string().trim().min(2).max(160),
  level: z.enum(geographicLevels),
  parentKey: z.string().trim().max(160).default(""),
  stateKey: z.string().trim().max(100).default(""),
  isDemo: z.boolean().default(true),
});
export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  if (!(await requireAdmin()))
    return Response.json(
      { message: "Administrator access is required." },
      { status: 403 },
    );
  try {
    const input = schema.parse(await request.json());
    const item = await audited(
      "geography.save",
      "geography",
      input.key,
      async () => {
        if (input.parentKey === input.key)
          throw new DomainError("A geography cannot be its own parent.");
        if (input.level !== "national" && !input.parentKey)
          throw new DomainError("A parent geography is required.");
        const parent = input.parentKey
          ? await ElectionGeography().findOne({ key: input.parentKey }).lean()
          : null;
        if (input.parentKey && !parent)
          throw new DomainError("Parent geography does not exist.");
        const existing = await ElectionGeography()
          .findOne({ key: input.key })
          .lean();
        if (
          existing &&
          (existing.level !== input.level ||
            existing.parentKey !== (input.parentKey || null))
        )
          throw new DomainError(
            "Existing geography hierarchy cannot be reassigned.",
          );
        return ElectionGeography().findOneAndUpdate(
          { key: input.key },
          { $set: { ...input, parentKey: input.parentKey || null } },
          { upsert: true, returnDocument: "after", runValidators: true },
        );
      },
    );
    return Response.json({ geography: item });
  } catch (error) {
    return Response.json({ message: safeError(error) }, { status: 400 });
  }
}
