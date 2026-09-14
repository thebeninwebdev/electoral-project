import { normalizeGeoKey, scopedKey } from "@/lib/elections/domain";
export type EligibleVoter = {
  state: string;
  lga: string;
  areaCouncil?: string;
  ward?: string;
  senatorialDistrict?: string;
  federalConstituency?: string;
  stateConstituency?: string;
  status: "active" | "suspended";
  isEligible?: boolean;
  registrationStatus?: "unverified" | "verified";
};
export type EligibleRace = {
  office?: string;
  scopeKey?: string;
  stateKey?: string;
};
export function isVoterEligibleForRace(
  voter: EligibleVoter,
  race: EligibleRace,
  verified = voter.registrationStatus === "verified",
) {
  if (!verified || voter.status !== "active" || voter.isEligible === false)
    return false;
  const state = normalizeGeoKey(voter.state),
    fct = state === "fct" || state === "federal-capital-territory";
  switch (race.office) {
    case "PRESIDENT":
      return true;
    case "SENATOR":
      return (
        Boolean(voter.senatorialDistrict) &&
        scopedKey(voter.state, voter.senatorialDistrict) === race.scopeKey
      );
    case "HOUSE_OF_REPRESENTATIVES":
      return (
        Boolean(voter.federalConstituency) &&
        scopedKey(voter.state, voter.federalConstituency) === race.scopeKey
      );
    case "GOVERNOR":
      return !fct && state === race.stateKey;
    case "STATE_HOUSE_OF_ASSEMBLY":
      return (
        !fct &&
        Boolean(voter.stateConstituency) &&
        scopedKey(voter.state, voter.stateConstituency) === race.scopeKey
      );
    case "LOCAL_GOVERNMENT_CHAIRMAN":
      return !fct && scopedKey(voter.state, voter.lga) === race.scopeKey;
    case "AREA_COUNCIL_CHAIRMAN":
      return (
        fct &&
        scopedKey("fct", voter.areaCouncil ?? voter.lga) === race.scopeKey
      );
    case "WARD_COUNCILLOR":
      return (
        Boolean(voter.ward) &&
        scopedKey(
          voter.state,
          fct ? (voter.areaCouncil ?? voter.lga) : voter.lga,
          voter.ward,
        ) === race.scopeKey
      );
    default:
      return false;
  }
}
export { effectiveStatus } from "./lifecycle";
