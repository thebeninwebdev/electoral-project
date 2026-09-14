import "server-only";
import { requireAdmin } from "@/lib/auth/authorization";
import { connectMongoose } from "@/lib/db/mongoose";
import { AuditLog } from "@/models/audit-log";
import { DomainError } from "@/lib/api-error";
// Intent precedes mutation. An interrupted confirmation remains requested for review.
export async function audited<T>(
  action: string,
  entity: string,
  entityId: string,
  operation: () => Promise<T>,
) {
  const session = await requireAdmin();
  if (!session) throw new DomainError("Administrator access is required.");
  await connectMongoose();
  const entry = await AuditLog().create({
    actorId: session.user.id,
    action,
    entity,
    entityId,
    outcome: "requested",
  });
  let mutationCompleted = false;
  try {
    const result = await operation();
    mutationCompleted = true;
    const savedId =
      result && typeof result === "object"
        ? "_id" in result
          ? String(result._id)
          : "id" in result
            ? String(result.id)
            : entityId
        : entityId;
    await AuditLog().updateOne(
      { _id: entry._id },
      { $set: { outcome: "completed", entityId: savedId } },
    );
    return result;
  } catch (error) {
    if (mutationCompleted)
      throw new DomainError(
        "The record was saved, but audit confirmation is pending. Refresh before retrying.",
      );
    await AuditLog()
      .updateOne({ _id: entry._id }, { $set: { outcome: "failed" } })
      .catch(() => {});
    throw error;
  }
}
