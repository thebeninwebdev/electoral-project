import { z } from "zod";

const nameText = z.string().trim().min(1, "This field is required.").max(80).regex(/^[\p{L}]+(?:[ '-][\p{L}]+)*$/u, "Use letters, spaces, hyphens or apostrophes only.");
const trimmedText = z.string().trim().min(1, "This field is required.");

export const voterInputSchema = z.object({
  isDemo: z.boolean().optional(),
  voterId: trimmedText
    .min(6, "Voter ID must contain at least 6 characters.")
    .max(30, "Voter ID is too long."),
  firstName: nameText,
  middleName: z.string().trim().max(80).regex(/^[\p{L}]+(?:[ '-][\p{L}]+)*$/u, "Use letters, spaces, hyphens or apostrophes only.").optional().default(""),
  surname: nameText,
  dateOfBirth: z.iso.date("Enter a valid date of birth."),
  email: z.email("Enter a valid email address.").trim(),
  phoneNumber: z.string().trim().max(30).optional().default(""),
  state: trimmedText.max(80),
  lga: trimmedText.max(100),
  areaCouncil: z.string().trim().max(100).optional(),
  pollingUnit: trimmedText.max(140),
  ward: z.string().trim().max(120).optional().default(""),
  senatorialDistrict: z.string().trim().max(140).optional().default(""),
  federalConstituency: z.string().trim().max(140).optional().default(""),
  stateConstituency: z.string().trim().max(140).optional().default(""),
  stateKey: z.string().trim().optional(),
  senatorialDistrictKey: z.string().trim().optional(),
  federalConstituencyKey: z.string().trim().optional(),
  stateConstituencyKey: z.string().trim().optional(),
  localGovernmentAreaKey: z.string().trim().optional(),
  areaCouncilKey: z.string().trim().optional(),
  wardKey: z.string().trim().optional(),
  registrationStatus: z.enum(["unverified", "verified"]).optional(),
  isEligible: z.boolean().optional().default(true),
  status: z.enum(["active", "suspended"]).default("active"),
});

export const registrationSchema = z
  .object({
    voterId: trimmedText,
    fullName: trimmedText,
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z.string(),
    claimToken: z.string().trim().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type VoterInput = z.infer<typeof voterInputSchema>;

export type VoterRecord = VoterInput & {
  id: string;
  authUserId?: string;
  activatedAt?: string;
  createdAt: string;
  updatedAt: string;
};

export function normalizeVoterInput(input: VoterInput): VoterInput {
  const key = (value?: string) =>
    value
      ?.normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") ?? "";
  return {
    ...input,
    voterId: input.voterId.toUpperCase(),
    firstName: input.firstName.trim(),
    middleName: input.middleName?.trim() ?? "",
    surname: input.surname.trim(),
    email: input.email.toLowerCase(),
    phoneNumber: input.phoneNumber?.trim() ?? "",
    state: input.state.trim(),
    lga: input.lga.trim(),
    areaCouncil: input.areaCouncil?.trim(),
    pollingUnit: input.pollingUnit.trim(),
    ward: input.ward?.trim() ?? "",
    senatorialDistrict: input.senatorialDistrict?.trim() ?? "",
    federalConstituency: input.federalConstituency?.trim() ?? "",
    stateConstituency: input.stateConstituency?.trim() ?? "",
    stateKey: key(input.state),
    senatorialDistrictKey: key(input.senatorialDistrict),
    federalConstituencyKey: key(input.federalConstituency),
    stateConstituencyKey: key(input.stateConstituency),
    localGovernmentAreaKey: key(input.lga),
    areaCouncilKey: key(input.areaCouncil),
    wardKey: key(input.ward),
    registrationStatus: input.registrationStatus,
  };
}

export function getVoterFullName(
  voter: Pick<VoterInput, "firstName" | "middleName" | "surname">,
) {
  return [voter.firstName, voter.middleName, voter.surname]
    .filter(Boolean)
    .join(" ");
}
