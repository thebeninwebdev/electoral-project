import "server-only";

import type { ElectionDocument } from "@/models/election";
import type { VoterDocument } from "@/models/voter";

const same = (a?: string, b?: string) => Boolean(a && b && a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase());

export function isVoterEligibleForElection(voter: VoterDocument, election: ElectionDocument, emailVerified = true) {
  if (voter.status !== "active" || !emailVerified || voter.isEligible === false) return false;
  if (election.status === "draft" || election.status === "cancelled") return false;
  switch (election.type) {
    case "presidential": return true;
    case "governorship": return same(voter.state, election.state);
    case "senatorial": return same(voter.senatorialDistrict, election.senatorialDistrict);
    case "house_of_representatives": return same(voter.federalConstituency, election.federalConstituency);
    case "state_house_of_assembly": return same(voter.stateConstituency, election.stateConstituency);
    case "lga_chairmanship": return same(voter.state, election.state) && same(voter.lga, election.lga);
    case "councillorship": return same(voter.state, election.state) && same(voter.lga, election.lga) && same(voter.ward, election.ward);
    default: return false;
  }
}

export function eligibilityExplanation(voter: VoterDocument, election: ElectionDocument) {
  if (election.type === "presidential") return "You are eligible because this is a national election.";
  if (election.type === "governorship") return `You are eligible because you are registered in ${voter.state} State.`;
  if (election.type === "lga_chairmanship" || election.type === "councillorship") return `You are eligible because you are registered in ${voter.lga} Local Government Area.`;
  const area = election.senatorialDistrict ?? election.federalConstituency ?? election.stateConstituency;
  return `You are eligible because you are registered in ${area}.`;
}
