import { z } from "zod";
import {
  electionCategories,
  electionStatuses,
  geographicLevels,
  raceOffices,
} from "@/models/election-domain";

export const normalizeGeoKey = (value?: string) =>
  value
    ?.normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") ?? "";
export const scopedKey = (...values: Array<string | undefined>) =>
  values.map(normalizeGeoKey).filter(Boolean).join(":");

export const electionEventInputSchema = z
  .object({
    title: z.string().trim().min(3).max(160),
    slug: z
      .string()
      .trim()
      .min(3)
      .max(180)
      .regex(/^[a-z0-9-]+$/),
    description: z.string().trim().max(2000).default(""),
    category: z.enum(electionCategories),
    electionDate: z.coerce.date(),
    startTime: z.coerce.date(),
    endTime: z.coerce.date(),
    timezone: z.literal("Africa/Lagos").default("Africa/Lagos"),
    status: z.enum(electionStatuses).default("draft"),
    electoralAuthority: z.string().trim().min(2),
    geographicScope: z.string().trim().min(2),
    state: z.string().trim().optional(),
    localGovernmentArea: z.string().trim().optional(),
    areaCouncil: z.string().trim().optional(),
    isPublished: z.boolean().default(false),
    isDemo: z.boolean().default(false),
  })
  .refine((v) => v.endTime > v.startTime, {
    message: "End time must be after start time.",
    path: ["endTime"],
  })
  .refine(
    (v) =>
      v.category !== "state" || (v.state && normalizeGeoKey(v.state) !== "fct"),
    { message: "FCT cannot have state elections.", path: ["state"] },
  );

export const raceInputSchema = z
  .object({
    electionEventId: z.string().regex(/^[a-f0-9]{24}$/i, "Invalid identifier."),
    office: z.enum(raceOffices),
    title: z.string().trim().min(3).max(180),
    description: z.string().trim().max(2000).default(""),
    geographicLevel: z.enum(geographicLevels),
    state: z.string().trim().optional(),
    senatorialDistrict: z.string().trim().optional(),
    federalConstituency: z.string().trim().optional(),
    stateConstituency: z.string().trim().optional(),
    localGovernmentArea: z.string().trim().optional(),
    areaCouncil: z.string().trim().optional(),
    ward: z.string().trim().optional(),
    status: z.enum(electionStatuses).default("scheduled"),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    displayOrder: z.number().int().min(0).default(0),
    isDemo: z.boolean().default(false),
  })
  .superRefine((v, ctx) => {
    if (
      v.office === "PRESIDENT" &&
      [
        v.state,
        v.localGovernmentArea,
        v.areaCouncil,
        v.ward,
        v.senatorialDistrict,
        v.federalConstituency,
        v.stateConstituency,
      ].some(Boolean)
    )
      ctx.addIssue({
        code: "custom",
        path: ["state"],
        message:
          "Presidential races must use national scope without local boundaries.",
      });
    const require = (field: keyof typeof v, offices: string[]) => {
      if (offices.includes(v.office) && !v[field])
        ctx.addIssue({
          code: "custom",
          path: [field],
          message: `${String(field)} is required for ${v.office}.`,
        });
    };
    require("state", [
      "SENATOR",
      "HOUSE_OF_REPRESENTATIVES",
      "GOVERNOR",
      "STATE_HOUSE_OF_ASSEMBLY",
      "LOCAL_GOVERNMENT_CHAIRMAN",
      "AREA_COUNCIL_CHAIRMAN",
      "WARD_COUNCILLOR",
    ]);
    require("senatorialDistrict", ["SENATOR"]);
    require("federalConstituency", ["HOUSE_OF_REPRESENTATIVES"]);
    require("stateConstituency", ["STATE_HOUSE_OF_ASSEMBLY"]);
    require("localGovernmentArea", ["LOCAL_GOVERNMENT_CHAIRMAN"]);
    require("areaCouncil", ["AREA_COUNCIL_CHAIRMAN"]);
    require("ward", ["WARD_COUNCILLOR"]);
    const expectedLevel: Record<typeof v.office, typeof v.geographicLevel> = {
      PRESIDENT: "national",
      SENATOR: "senatorial_district",
      HOUSE_OF_REPRESENTATIVES: "federal_constituency",
      GOVERNOR: "state",
      STATE_HOUSE_OF_ASSEMBLY: "state_constituency",
      LOCAL_GOVERNMENT_CHAIRMAN: "local_government_area",
      AREA_COUNCIL_CHAIRMAN: "area_council",
      WARD_COUNCILLOR: "ward",
    };
    if (v.geographicLevel !== expectedLevel[v.office])
      ctx.addIssue({
        code: "custom",
        path: ["geographicLevel"],
        message: `${v.office} requires geographic level ${expectedLevel[v.office]}.`,
      });
    if (
      v.office === "WARD_COUNCILLOR" &&
      !v.localGovernmentArea &&
      !v.areaCouncil
    )
      ctx.addIssue({
        code: "custom",
        path: ["localGovernmentArea"],
        message: "Councillorship requires an LGA or FCT area council.",
      });
    if (
      ["GOVERNOR", "STATE_HOUSE_OF_ASSEMBLY"].includes(v.office) &&
      normalizeGeoKey(v.state) === "fct"
    )
      ctx.addIssue({
        code: "custom",
        path: ["state"],
        message: "FCT cannot have this office.",
      });
    if (
      v.office === "AREA_COUNCIL_CHAIRMAN" &&
      normalizeGeoKey(v.state) !== "fct"
    )
      ctx.addIssue({
        code: "custom",
        path: ["state"],
        message: "Area council races are only valid in the FCT.",
      });
    if (v.localGovernmentArea && v.areaCouncil)
      ctx.addIssue({
        code: "custom",
        path: ["areaCouncil"],
        message: "Use either an LGA or an area council, not both.",
      });
    if (v.areaCouncil && normalizeGeoKey(v.state) !== "fct")
      ctx.addIssue({
        code: "custom",
        path: ["areaCouncil"],
        message: "Area councils must be in the FCT.",
      });
    if (
      v.office === "LOCAL_GOVERNMENT_CHAIRMAN" &&
      normalizeGeoKey(v.state) === "fct"
    )
      ctx.addIssue({
        code: "custom",
        path: ["office"],
        message: "Use an area council race in the FCT.",
      });
    if (v.endsAt <= v.startsAt)
      ctx.addIssue({
        code: "custom",
        path: ["endsAt"],
        message: "End time must be after start time.",
      });
  });

export const candidateInputSchema = z.object({
  electionRaceId: z.string().regex(/^[a-f0-9]{24}$/i, "Invalid identifier."),
  partyId: z.string().regex(/^[a-f0-9]{24}$/i, "Invalid identifier."),
  fullName: z.string().trim().min(3).max(160),
  photograph: z.string().trim().default(""),
  biography: z.string().trim().max(3000).default(""),
  manifesto: z.string().trim().max(5000).default(""),
  ballotPosition: z.number().int().min(1),
  runningMate: z
    .object({
      fullName: z.string().trim().min(3),
      title: z.string().trim().min(2),
    })
    .optional(),
  isActive: z.boolean().default(true),
  isDemo: z.boolean().default(false),
});

export function raceScope(input: z.infer<typeof raceInputSchema>) {
  switch (input.office) {
    case "PRESIDENT":
      return "nigeria";
    case "SENATOR":
      return scopedKey(input.state, input.senatorialDistrict);
    case "HOUSE_OF_REPRESENTATIVES":
      return scopedKey(input.state, input.federalConstituency);
    case "GOVERNOR":
      return normalizeGeoKey(input.state);
    case "STATE_HOUSE_OF_ASSEMBLY":
      return scopedKey(input.state, input.stateConstituency);
    case "LOCAL_GOVERNMENT_CHAIRMAN":
      return scopedKey(input.state, input.localGovernmentArea);
    case "AREA_COUNCIL_CHAIRMAN":
      return scopedKey("fct", input.areaCouncil);
    case "WARD_COUNCILLOR":
      return scopedKey(
        input.state,
        input.areaCouncil || input.localGovernmentArea,
        input.ward,
      );
  }
}
