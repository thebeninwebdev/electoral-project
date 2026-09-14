import { Schema, model, models } from "mongoose";
const schema = new Schema(
  {
    actorId: { type: String, required: true },
    action: { type: String, required: true },
    entity: { type: String, required: true },
    entityId: { type: String, required: true },
    outcome: {
      type: String,
      enum: ["requested", "completed", "failed"],
      required: true,
    },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { collection: "administrative_audit_log" },
);
export const AuditLog = () =>
  models.AdministrativeAuditLog ?? model("AdministrativeAuditLog", schema);
