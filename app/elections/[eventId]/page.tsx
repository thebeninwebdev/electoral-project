import Link from "next/link";
import { ArrowLeft, BarChart3, CalendarDays, Landmark, MapPin, Vote } from "@/components/ui/icons";
import { notFound } from "next/navigation";
import { getStoredElectionResults } from "@/lib/elections/service";

export const dynamic = "force-dynamic";

type Candidate = { id: string; fullName: string; votes: number; partyId?: { abbreviation?: string; color?: string } };
type Race = { id: string; title: string; turnout: number; candidates: Candidate[] };
type Event = { id: string; title: string; description?: string; geographicScope: string; electoralAuthority: string; startTime: string; endTime: string; effectiveStatus: string; races: Race[] };

export default async function ElectionPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const event = (await getStoredElectionResults()).find((item: { id: string }) => item.id === eventId) as Event | undefined;
  if (!event) notFound();
  const totalVotes = event.races.reduce((sum, race) => sum + race.turnout, 0);
  const formatDate = (value: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Lagos" }).format(new Date(value));

  return <main className="min-h-screen bg-slate-50 text-slate-950">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6"><Link href="/" className="flex items-center gap-3"><Landmark className="size-7 text-[#008753]" /><span className="font-bold">National Electoral Portal</span></Link><Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#007649]"><ArrowLeft className="size-4" />All elections</Link></div></header>
    <section className="bg-[#063f2e] text-white"><div className="mx-auto max-w-6xl px-4 py-12 sm:px-6"><div className="flex flex-wrap items-center gap-3 text-sm text-emerald-100"><span className="inline-flex items-center gap-2"><MapPin className="size-4" />{event.geographicScope}</span><span>|</span><span>{event.electoralAuthority}</span></div><div className="mt-3 flex flex-wrap items-start justify-between gap-5"><div><h1 className="max-w-4xl text-3xl font-bold tracking-tight sm:text-5xl">{event.title}</h1>{event.description ? <p className="mt-4 max-w-3xl text-emerald-50">{event.description}</p> : null}</div><span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase">{event.effectiveStatus}</span></div><div className="mt-7 flex flex-wrap gap-4 text-sm"><span className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2"><Vote className="size-4" />{totalVotes.toLocaleString()} votes recorded</span><span className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2"><CalendarDays className="size-4" />{formatDate(event.startTime)} - {formatDate(event.endTime)} WAT</span></div></div></section>
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6"><div className="mb-6"><p className="text-sm font-bold uppercase tracking-wider text-[#007649]">Election results</p><h2 className="mt-1 text-2xl font-bold">All races</h2></div>{event.races.length ? <div className="grid gap-6 lg:grid-cols-2">{event.races.map((race) => { const highest = Math.max(1, ...race.candidates.map((candidate) => candidate.votes)); return <article key={race.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="mb-5 flex items-start justify-between gap-4"><h3 className="text-lg font-bold">{race.title}</h3><span className="whitespace-nowrap text-xs font-semibold text-slate-500">{race.turnout.toLocaleString()} votes</span></div><div className="space-y-5">{race.candidates.map((candidate) => { const percent = race.turnout ? candidate.votes / race.turnout * 100 : 0; return <div key={candidate.id}><div className="mb-2 flex justify-between gap-4 text-sm"><span className="font-semibold">{candidate.fullName} <span className="font-normal text-slate-500">{candidate.partyId?.abbreviation ?? "IND"}</span></span><span className="tabular-nums">{candidate.votes.toLocaleString()} ({percent.toFixed(1)}%)</span></div><div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${candidate.votes / highest * 100}%`, backgroundColor: candidate.partyId?.color ?? "#008753" }} /></div></div>})}</div></article> })}</div> : <div className="rounded-2xl border border-dashed bg-white p-12 text-center"><BarChart3 className="mx-auto size-10 text-slate-400" /><h2 className="mt-4 text-lg font-bold">No races published</h2></div>}</section>
  </main>;
}
