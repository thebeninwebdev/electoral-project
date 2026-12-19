import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

/**
 * Authored, fixed fictional result snapshots for the academic research fixture.
 * These are NOT cast ballots or entries in the electoral register.
 */
const researchTallySchema = new Schema({
  raceId: { type: Schema.Types.ObjectId, ref: "ElectionRace", required: true, index: true },
  candidateId: { type: Schema.Types.ObjectId, ref: "Candidate", required: true },
  votes: { type: Number, required: true, min: 0 },
  fixture: { type: String, required: true, default: "research-nationwide-v1" },
}, { collection: "research_fictional_tallies", timestamps: false });

researchTallySchema.index(
  { raceId: 1, candidateId: 1 },
  { unique: true, name: "one_fictional_result_per_race_candidate" },
);

export type ResearchTallyData = InferSchemaType<typeof researchTallySchema>;
export const ResearchTally = (): Model<ResearchTallyData> =>
  (models.ResearchTally as Model<ResearchTallyData> | undefined) ??
  model("ResearchTally", researchTallySchema);
