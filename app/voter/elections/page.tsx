import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, CheckCircle2, Clock3, Landmark, MapPin } from "@/components/ui/icons";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getVoterElectionDashboard } from "@/lib/elections/service";

export const metadata: Metadata = { title: "My Elections" };
export const dynamic = "force-dynamic";
const officeLabel: Record<string, string> = { PRESIDENT: "President", SENATOR: "Senate", HOUSE_OF_REPRESENTATIVES: "House of Representatives", GOVERNOR: "Governor", STATE_HOUSE_OF_ASSEMBLY: "State House of Assembly", LOCAL_GOVERNMENT_CHAIRMAN: "LGA Chairman", AREA_COUNCIL_CHAIRMAN: "Area Council Chairman", WARD_COUNCILLOR: "Ward Councillor" };
const statusStyle: Record<string, string> = { ongoing: "bg-emerald-100 text-emerald-800", scheduled: "bg-blue-100 text-blue-800", completed: "bg-slate-200 text-slate-700" };
type DashboardRace = { id: string; office: string; title: string; hasVoted: boolean; effectiveStatus: string };
type DashboardEvent = { id: string; category: string; title: string; description: string; effectiveStatus: string; startTime: string; endTime: string; electoralAuthority: string; races: DashboardRace[] };
const formatDate = (date: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" }).format(new Date(date));

export default async function ElectionsPage() {
  const data = await getVoterElectionDashboard();
  if (!data) redirect("/login");
  const location = [["State", data.voter.state], ["LGA / Area Council", data.voter.areaCouncil || data.voter.lga], ["Ward", data.voter.ward || "Not recorded"], ["Polling Unit", data.voter.pollingUnit]];
  const events = data.events as unknown as DashboardEvent[];
  return <main className="min-h-screen bg-slate-50 text-slate-950">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6"><Link href="/dashboard" className="flex items-center gap-3"><Landmark className="size-7 text-[#008753]" /><span className="font-bold">National Electoral Portal</span></Link><SignOutButton /></div></header>
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Your elections and races</h1><p className="mt-2 text-slate-600">Eligibility is based only on your registered electoral location.</p>
      <section aria-label="Registered voter location" className="my-7 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5"><div className="mb-4 flex items-center gap-2 font-semibold text-emerald-900"><MapPin className="size-5" />Registered location</div><dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{location.map(([term, value]) => <div key={term}><dt className="text-xs font-medium uppercase text-emerald-800">{term}</dt><dd className="mt-1 text-sm font-semibold">{value}</dd></div>)}</dl></section>
      {events.length ? <div className="space-y-7">{events.map((event) => <Card key={event.id} className="overflow-hidden"><div className="h-1 bg-[#008753]" /><CardContent className="p-0"><div className="border-b border-slate-100 p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wide text-[#007649]">{event.category} election</p><h2 className="mt-1 text-2xl font-bold">{event.title}</h2><p className="mt-2 text-sm text-slate-600">{event.description}</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[event.effectiveStatus] ?? "bg-amber-100 text-amber-800"}`}>{event.effectiveStatus}</span></div><p className="mt-4 flex items-center gap-2 text-xs text-slate-500"><Clock3 className="size-4" />{formatDate(event.startTime)} - {formatDate(event.endTime)} WAT | {event.electoralAuthority}</p></div><ul className="divide-y divide-slate-100">{event.races.map((race) => <li key={race.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-semibold uppercase text-slate-500">{officeLabel[race.office] ?? race.office}</p><h3 className="font-bold">{race.title}</h3><p className="mt-1 text-sm text-slate-500">{race.hasVoted ? "Vote submitted" : race.effectiveStatus === "ongoing" ? "Ready to vote" : race.effectiveStatus}</p></div>{race.hasVoted ? <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700"><CheckCircle2 className="size-5" />Voted</span> : <Button asChild variant={race.effectiveStatus === "ongoing" ? "default" : "outline"}><Link href={`/voter/elections/${race.id}`}>{race.effectiveStatus === "ongoing" ? "View ballot" : "View race"}</Link></Button>}</li>)}</ul></CardContent></Card>)}</div> : <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center"><CalendarDays className="mx-auto size-10 text-slate-400" /><h2 className="mt-4 text-lg font-bold">No relevant elections</h2><p className="mt-2 text-sm text-slate-600">Published elections matching your registered location will appear here.</p></div>}
    </div>
  </main>;
}
