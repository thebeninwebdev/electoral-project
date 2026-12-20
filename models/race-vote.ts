import { InferSchemaType, Model, Schema, model, models } from "mongoose";

const participationSchema = new Schema({
  voterId: { type: Schema.Types.ObjectId, required: true, index: true },
  raceId: { type: Schema.Types.ObjectId, ref: "ElectionRace", required: true, index: true },
  ballotReceipt: { type: String, required: true, unique: true },
  votedAt: { type: Date, required: true },
  expiresAt: { type: Date },
}, { timestamps: false, collection: "race_participation" });
participationSchema.index({ voterId: 1, raceId: 1 }, { unique: true, name: "one_vote_per_voter_race" });
participationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0, name: "expire_simulation_participation" });

const anonymousBallotSchema = new Schema({
  raceId: { type: Schema.Types.ObjectId, ref: "ElectionRace", required: true, index: true },
  candidateId: { type: Schema.Types.ObjectId, ref: "Candidate", required: true, index: true },
  receipt: { type: String, required: true, unique: true },
  submittedAt: { type: Date, required: true },
  expiresAt: { type: Date },
}, { timestamps: false, collection: "anonymous_ballots" });
anonymousBallotSchema.index({ raceId: 1, candidateId: 1 });
anonymousBallotSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0, name: "expire_simulation_ballots" });

function typedModel<T>(name: string, schema: Schema<T>): Model<T> {
  return (models[name] as Model<T> | undefined) ?? model<T>(name, schema);
}
export type RaceParticipationData = InferSchemaType<typeof participationSchema>;
export type AnonymousBallotData = InferSchemaType<typeof anonymousBallotSchema>;
export const RaceParticipation = () => typedModel("RaceParticipation", participationSchema);
export const AnonymousBallot = () => typedModel("AnonymousBallot", anonymousBallotSchema);
