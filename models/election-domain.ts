import { InferSchemaType, Model, Schema, Types, model, models } from "mongoose";

export const electionCategories = ["federal", "state", "local"] as const;
export const electionStatuses = [
  "draft",
  "scheduled",
  "ongoing",
  "completed",
  "cancelled",
] as const;
export const raceOffices = [
  "PRESIDENT",
  "SENATOR",
  "HOUSE_OF_REPRESENTATIVES",
  "GOVERNOR",
  "STATE_HOUSE_OF_ASSEMBLY",
  "LOCAL_GOVERNMENT_CHAIRMAN",
  "AREA_COUNCIL_CHAIRMAN",
  "WARD_COUNCILLOR",
] as const;
export const geographicLevels = [
  "national",
  "state",
  "senatorial_district",
  "federal_constituency",
  "state_constituency",
  "local_government_area",
  "area_council",
  "ward",
] as const;

const electionEventSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },
    description: { type: String, default: "" },
    category: {
      type: String,
      enum: electionCategories,
      required: true,
      index: true,
    },
    electionDate: { type: Date, required: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    timezone: { type: String, default: "Africa/Lagos" },
    status: {
      type: String,
      enum: electionStatuses,
      default: "draft",
      index: true,
    },
    electoralAuthority: { type: String, required: true },
    geographicScope: { type: String, required: true },
    state: { type: String },
    stateKey: { type: String },
    localGovernmentArea: { type: String },
    localGovernmentAreaKey: { type: String },
    areaCouncil: { type: String },
    areaCouncilKey: { type: String },
    isPublished: { type: Boolean, default: false, index: true },
    voteRevision: { type: Number, default: 0 },
    isDemo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true, collection: "election_events" },
);
electionEventSchema.index({ status: 1, startTime: 1, endTime: 1 });

const electionRaceSchema = new Schema(
  {
    electionEventId: {
      type: Schema.Types.ObjectId,
      ref: "ElectionEvent",
      required: true,
      index: true,
    },
    office: { type: String, enum: raceOffices, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    geographicLevel: { type: String, enum: geographicLevels, required: true },
    scopeKey: { type: String, required: true },
    state: String,
    stateKey: String,
    senatorialDistrict: String,
    senatorialDistrictKey: String,
    federalConstituency: String,
    federalConstituencyKey: String,
    stateConstituency: String,
    stateConstituencyKey: String,
    localGovernmentArea: String,
    localGovernmentAreaKey: String,
    areaCouncil: String,
    areaCouncilKey: String,
    ward: String,
    wardKey: String,
    status: {
      type: String,
      enum: electionStatuses,
      default: "scheduled",
      index: true,
    },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    displayOrder: { type: Number, default: 0 },
    resultsPublishedAt: { type: Date, default: null },
    voteRevision: { type: Number, default: 0 },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true, collection: "election_races" },
);
electionRaceSchema.index(
  { electionEventId: 1, office: 1, scopeKey: 1 },
  { unique: true, name: "unique_event_office_scope" },
);
electionRaceSchema.index({ status: 1, startsAt: 1, endsAt: 1 });

const politicalPartySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    abbreviation: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      unique: true,
    },
    logo: { type: String, default: "" },
    color: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true, collection: "political_parties" },
);

const runningMateSchema = new Schema(
  {
    fullName: { type: String, required: true },
    title: { type: String, required: true },
  },
  { _id: false },
);

const candidateSchema = new Schema(
  {
    electionRaceId: {
      type: Schema.Types.ObjectId,
      ref: "ElectionRace",
      required: true,
      index: true,
    },
    partyId: {
      type: Schema.Types.ObjectId,
      ref: "PoliticalParty",
      required: true,
      index: true,
    },
    fullName: { type: String, required: true, trim: true },
    photograph: { type: String, default: "" },
    biography: { type: String, default: "" },
    manifesto: { type: String, default: "" },
    ballotPosition: { type: Number, required: true, min: 1 },
    runningMate: { type: runningMateSchema },
    isActive: { type: Boolean, default: true },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true, collection: "candidates" },
);
candidateSchema.index(
  { electionRaceId: 1, ballotPosition: 1 },
  { unique: true },
);
candidateSchema.index({ electionRaceId: 1, partyId: 1 }, { unique: true });

const geographySchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    level: { type: String, enum: geographicLevels, required: true },
    parentKey: { type: String, default: null, index: true },
    stateKey: String,
    isFct: { type: Boolean, default: false },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true, collection: "election_geographies" },
);

function typedModel<T>(name: string, schema: Schema<T>): Model<T> {
  return (models[name] as Model<T> | undefined) ?? model<T>(name, schema);
}

export type ElectionEventData = InferSchemaType<typeof electionEventSchema>;
export type ElectionRaceData = InferSchemaType<typeof electionRaceSchema>;
export type PoliticalPartyData = InferSchemaType<typeof politicalPartySchema>;
export type CandidateData = InferSchemaType<typeof candidateSchema>;
export type GeographyData = InferSchemaType<typeof geographySchema>;

export const ElectionEvent = () =>
  typedModel("ElectionEvent", electionEventSchema);
export const ElectionRace = () =>
  typedModel("ElectionRace", electionRaceSchema);
export const PoliticalParty = () =>
  typedModel("PoliticalParty", politicalPartySchema);
export const Candidate = () => {
  PoliticalParty();
  return typedModel("Candidate", candidateSchema);
};
export const ElectionGeography = () =>
  typedModel("ElectionGeography", geographySchema);
export { Types };
