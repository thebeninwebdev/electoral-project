import { redirect } from "next/navigation";
import { getSimulationSession } from "@/lib/simulation/session";
export const dynamic = "force-dynamic";
export default async function LegacyPublicAuthPage() { redirect((await getSimulationSession()) ? "/dashboard" : "/voter-card"); }
