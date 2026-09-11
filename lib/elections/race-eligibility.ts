import { normalizeGeoKey, scopedKey } from "@/lib/elections/domain";
export type EligibleVoter = { state:string; lga:string; areaCouncil?:string; ward?:string; senatorialDistrict?:string; federalConstituency?:string; stateConstituency?:string; status:"active"|"suspended"; isEligible?:boolean; registrationStatus?:"unverified"|"verified" };
export type EligibleRace = { office?:string; scopeKey?:string; stateKey?:string };
export function isVoterEligibleForRace(voter:EligibleVoter,race:EligibleRace,verified=voter.registrationStatus==="verified"){
 if(!verified||voter.status!=="active"||voter.isEligible===false)return false;
 const state=normalizeGeoKey(voter.state),fct=state==="fct"||state==="federal-capital-territory";
 switch(race.office){
  case "PRESIDENT":return true;
  case "SENATOR":return scopedKey(voter.state,voter.senatorialDistrict)===race.scopeKey;
  case "HOUSE_OF_REPRESENTATIVES":return scopedKey(voter.state,voter.federalConstituency)===race.scopeKey;
  case "GOVERNOR":return !fct&&state===race.stateKey;
  case "STATE_HOUSE_OF_ASSEMBLY":return !fct&&scopedKey(voter.state,voter.stateConstituency)===race.scopeKey;
  case "LOCAL_GOVERNMENT_CHAIRMAN":return !fct&&scopedKey(voter.state,voter.lga)===race.scopeKey;
  case "AREA_COUNCIL_CHAIRMAN":return fct&&scopedKey("fct",voter.areaCouncil??voter.lga)===race.scopeKey;
  case "WARD_COUNCILLOR":return scopedKey(voter.state,fct?(voter.areaCouncil??voter.lga):voter.lga,voter.ward)===race.scopeKey;
  default:return false;
 }
}
export function effectiveStatus(status:string,startsAt:Date|string,endsAt:Date|string,now=new Date()){
 if(status==="cancelled"||status==="draft"||status==="completed")return status;
 if(now<new Date(startsAt))return "scheduled";
 if(now>new Date(endsAt))return "completed";
 return "ongoing";
}
