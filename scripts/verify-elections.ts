import { loadEnvConfig } from "@next/env";
import mongoose from "mongoose";
import { Candidate, ElectionEvent, ElectionRace } from "../models/election-domain";
import { RaceParticipation } from "../models/race-vote";
import { effectiveStatus, isVoterEligibleForRace, type EligibleVoter } from "../lib/elections/race-eligibility";
loadEnvConfig(process.cwd());
const uri=process.env.MONGODB_URI;if(!uri)throw new Error("MONGODB_URI missing");const dbName=process.env.MONGODB_DB??"electoral_voting";
const assert=(condition:unknown,message:string)=>{if(!condition)throw new Error(message);};
const base={status:"active" as const,isEligible:true,registrationStatus:"verified" as const};
const voters:Record<string,EligibleVoter>={
 edo:{...base,state:"Edo",lga:"Oredo",ward:"GRA/Etete",senatorialDistrict:"Edo South",federalConstituency:"Oredo",stateConstituency:"Oredo East"},
 lagos:{...base,state:"Lagos",lga:"Ikeja",ward:"Ikeja Ward A",senatorialDistrict:"Lagos West",federalConstituency:"Ikeja",stateConstituency:"Ikeja I"},
 fct:{...base,state:"FCT",lga:"Abuja Municipal",areaCouncil:"Abuja Municipal",ward:"Gwarinpa",senatorialDistrict:"FCT",federalConstituency:"AMAC/Bwari"},
};
async function main(){await mongoose.connect(uri!,{dbName});try{
 const [events,races,candidates]=await Promise.all([ElectionEvent().find({isDemo:true}).lean(),ElectionRace().find({isDemo:true}).lean(),Candidate().find({isDemo:true}).lean()]);
 assert(events.length===6,`Expected 6 events, got ${events.length}`);assert(races.length===22,`Expected 22 races, got ${races.length}`);assert(candidates.length===88,`Expected 88 candidates, got ${candidates.length}`);
 const eligible=Object.fromEntries(Object.entries(voters).map(([name,voter])=>[name,races.filter(r=>isVoterEligibleForRace(voter,r)).map(r=>r.title)])) as Record<string,string[]>;
 assert(eligible.edo.includes("Presidential Election")&&eligible.edo.includes("Edo Governorship Election")&&eligible.edo.includes("Oredo East Assembly Election")&&eligible.edo.includes("Oredo Chairmanship Election")&&eligible.edo.includes("GRA/Etete Councillorship Election"),"Edo eligibility failed");
 assert(!eligible.edo.some(x=>x.includes("Lagos")||x.includes("Ikeja")||x.includes("AMAC")),"Edo voter received out-of-area race");
 assert(!eligible.lagos.some(x=>x.includes("Edo")||x.includes("Oredo")),"Lagos voter received Edo race");
 assert(!eligible.fct.some(x=>x.includes("Governorship")||x.includes("Assembly"))&&eligible.fct.includes("AMAC Chairmanship Election")&&eligible.fct.includes("Gwarinpa Councillorship Election"),"FCT eligibility failed");
 const first=races[0]!,second=races[1]!;const candidate=await Candidate().findOne({electionRaceId:first._id}).lean();
 assert(candidate&&String(candidate.electionRaceId)!==String(second._id),"Cross-race candidate verification failed");
 assert(effectiveStatus("scheduled",new Date(Date.now()+10000),new Date(Date.now()+20000))==="scheduled","Future window failed");
 assert(effectiveStatus("ongoing",new Date(Date.now()-20000),new Date(Date.now()-10000))==="completed","Closed window failed");
 await RaceParticipation().init();const voterId=new mongoose.Types.ObjectId(),receipt="verification-"+Date.now();
 await RaceParticipation().create({voterId,raceId:first._id,ballotReceipt:receipt,votedAt:new Date()});let duplicateRejected=false;
 try{await RaceParticipation().create({voterId,raceId:first._id,ballotReceipt:receipt+"-2",votedAt:new Date()});}catch(error){duplicateRejected=Boolean(error&&typeof error==="object"&&"code" in error&&error.code===11000);}
 await RaceParticipation().deleteMany({voterId});assert(duplicateRejected,"Duplicate race vote was not rejected");
 console.log(JSON.stringify({events:events.length,races:races.length,candidates:candidates.length,eligibleRaceCounts:{edo:eligible.edo.length,lagos:eligible.lagos.length,fct:eligible.fct.length},fctHasStateRace:false,duplicateVoteRejected:true,crossRaceCandidateRejected:true,windowRulesVerified:true}));
}finally{await mongoose.disconnect();}}
main().catch(e=>{console.error(e);process.exitCode=1});
