import Link from "next/link";
import { redirect } from "next/navigation";
import { Landmark } from "@/components/ui/icons";
import { ElectionManager } from "@/components/admin/election-manager";
import { requireAdmin } from "@/lib/auth/authorization";
import { connectMongoose } from "@/lib/db/mongoose";
import { Candidate, ElectionEvent, ElectionRace, PoliticalParty } from "@/models/election-domain";

export const dynamic = "force-dynamic";
export default async function AdminElectionsPage() {
  if (!(await requireAdmin())) redirect("/login");
  await connectMongoose();
  const [events, races, parties, candidates] = await Promise.all([
    ElectionEvent().find().sort({ startTime:-1 }).lean(), ElectionRace().find().sort({ title:1 }).lean(),
    PoliticalParty().find().sort({ abbreviation:1 }).lean(), Candidate().find().lean(),
  ]);
  const list = (items: Array<Record<string, unknown>>) => JSON.parse(JSON.stringify(items.map(item=>({ ...item, id:String(item._id), eventId:item.electionEventId ? String(item.electionEventId) : undefined }))));
  return <main className="min-h-screen bg-slate-50"><header className="border-b bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4"><Link href="/dashboard" className="flex items-center gap-3"><Landmark className="size-6 text-[#008753]" /><span className="font-bold">Election Administration</span></Link><Link href="/admin/electoral-register" className="text-sm font-semibold text-[#007649]">Voter register</Link></div></header><div className="mx-auto max-w-7xl px-4 py-8"><h1 className="text-3xl font-bold">Election management</h1><p className="mb-7 mt-2 text-slate-600">Create events, geographic races, parties and fictional or verified candidates. Invalid office/geography combinations are rejected server-side.</p><ElectionManager events={list(events)} races={list(races)} parties={list(parties)} candidates={list(candidates)} /></div></main>;
}
