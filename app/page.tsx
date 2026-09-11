import Link from "next/link";
import { ArrowRight, BarChart3, Landmark, LogIn, MapPin, Vote } from "@/components/ui/icons";
import { getStoredElectionResults } from "@/lib/elections/service";

export const dynamic = "force-dynamic";

type PublicCandidate = { id: string; fullName: string; votes: number; partyId?: { abbreviation?: string; color?: string } };
type PublicRace = { id: string; title: string; office?: string; turnout: number; candidates: PublicCandidate[] };
type PublicEvent = {
  id: string;
  title: string;
  description?: string;
  geographicScope: string;
  effectiveStatus: string;
  startTime: string;
  endTime: string;
  races: PublicRace[];
};

const statusDetails: Record<string, { label: string; className: string }> = {
  ongoing: { label: "Voting is open", className: "bg-emerald-100 text-emerald-800" },
  scheduled: { label: "Coming soon", className: "bg-sky-100 text-sky-800" },
  completed: { label: "Voting has ended", className: "bg-slate-200 text-slate-700" },
};

function eventStatus(event: PublicEvent) {
  return statusDetails[event.effectiveStatus] ?? { label: event.effectiveStatus, className: "bg-slate-200 text-slate-700" };
}

function eventTiming(event: PublicEvent) {
  const date = event.effectiveStatus === "completed" ? event.endTime : event.startTime;
  const label = event.effectiveStatus === "completed" ? "Ended" : event.effectiveStatus === "ongoing" ? "Opened" : "Starts";
  return `${label} ${new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" }).format(new Date(date))}`;
}

function officeLabel(office?: string) {
  const labels: Record<string, string> = {
    PRESIDENT: "President",
    GOVERNOR: "Governor",
    SENATOR: "Senate",
    HOUSE_OF_REPRESENTATIVES: "House of Reps",
    STATE_HOUSE_OF_ASSEMBLY: "State Assembly",
    LOCAL_GOVERNMENT_CHAIRMAN: "LGA Chairman",
    AREA_COUNCIL_CHAIRMAN: "Area Council",
    WARD_COUNCILLOR: "Councillor",
  };
  return office ? labels[office] ?? office.replaceAll("_", " ") : "Other races";
}

export default async function HomePage() {
  let resultsAvailable = true;
  let events: PublicEvent[] = [];
  try {
    events = await getStoredElectionResults() as PublicEvent[];
  } catch (error) {
    resultsAvailable = false;
    const reason = error instanceof Error ? error.name : "Database connection error";
    console.warn(`Stored election results are temporarily unavailable: ${reason}`);
  }

  const order: Record<string, number> = { ongoing: 0, scheduled: 1, completed: 2 };
  events.sort((a, b) => (order[a.effectiveStatus] ?? 3) - (order[b.effectiveStatus] ?? 3));
  const totalVotes = events.reduce((sum, event) => sum + event.races.reduce((raceSum, race) => raceSum + race.turnout, 0), 0);
  const openElections = events.filter((event) => event.effectiveStatus === "ongoing").length;
  const raceCounts = new Map<string, number>();
  for (const event of events) {
    for (const race of event.races) {
      const label = officeLabel(race.office);
      raceCounts.set(label, (raceCounts.get(label) ?? 0) + 1);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <header className="border-b border-white/10 bg-[#07111f] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center bg-[#12a05c]"><Landmark className="size-5" /></span>
            <span className="min-w-0"><span className="block truncate font-bold">National Electoral Portal</span><span className="hidden text-[11px] uppercase text-slate-400 sm:block">Election results and voter services</span></span>
          </Link>
          <div className="flex shrink-0 items-center gap-3">
            <Link href="/login" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-200 hover:text-white">
              <LogIn className="size-4" /><span className="hidden sm:inline">Log in to vote</span><span className="sm:hidden">Log in</span>
            </Link>
            <Link href="/register" className="bg-[#12a05c] px-4 py-2 text-sm font-bold text-white hover:bg-[#0d8b4f]">Register</Link>
          </div>
        </div>
      </header>

      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-11">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div><p className="text-xs font-bold uppercase text-[#0b8f51]">Election intelligence</p><h1 className="mt-2 max-w-3xl text-3xl font-bold text-[#07111f] sm:text-4xl">Live election results</h1><p className="mt-3 max-w-2xl leading-7 text-slate-600">Follow every contest and see how each candidate is doing as votes are counted from your election database.</p></div>
            <div className="flex items-center gap-3 border-l-4 border-[#12a05c] bg-emerald-50 px-4 py-3"><span className="relative flex size-3"><span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-50" /><span className="relative inline-flex size-3 rounded-full bg-emerald-600" /></span><div><div className="text-xs font-bold uppercase text-emerald-800">System status</div><div className="text-sm font-semibold text-slate-800">Results dashboard active</div></div></div>
          </div>
        </div>
      </section>

      <section className="bg-[#0b1728] text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-white/10 px-4 sm:grid-cols-4 sm:px-6">
          <div className="py-5 pr-4"><div className="text-[11px] font-bold uppercase text-slate-400">Status</div><div className="mt-1 font-bold text-[#35d07f]">{openElections > 0 ? "Live" : "Pending"}</div></div>
          <div className="px-4 py-5"><div className="text-[11px] font-bold uppercase text-slate-400">Votes counted</div><div className="mt-1 font-bold tabular-nums">{totalVotes.toLocaleString("en-NG")}</div></div>
          <div className="border-t border-white/10 px-4 py-5 sm:border-t-0"><div className="text-[11px] font-bold uppercase text-slate-400">Open elections</div><div className="mt-1 font-bold tabular-nums">{openElections}</div></div>
          <div className="border-t border-white/10 pl-4 py-5 sm:border-t-0"><div className="text-[11px] font-bold uppercase text-slate-400">Published</div><div className="mt-1 font-bold tabular-nums">{events.length} elections</div></div>
        </div>
      </section>

      {raceCounts.size > 0 ? <nav aria-label="Race overview" className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-3 sm:px-6">{Array.from(raceCounts).map(([label, count]) => <div key={label} className="flex shrink-0 items-center gap-2 border border-slate-200 px-3 py-2 text-sm"><span className="font-semibold text-slate-700">{label}</span><span className="bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">{count}</span></div>)}</div></nav> : null}

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase text-[#0b8f51]">Explore races</p>
          <h2 className="mt-2 text-2xl font-bold text-[#07111f]">Current elections</h2>
          <p className="mt-1 text-slate-600">Open elections are shown first. Vote totals update when this page is refreshed.</p>
        </div>

        {!resultsAvailable ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-8 text-center"><BarChart3 className="mx-auto size-10 text-amber-600" /><h3 className="mt-4 text-xl font-bold">Results temporarily unavailable</h3><p className="mt-2 text-sm text-slate-600">We could not reach the election database. Please try again shortly.</p></div>
        ) : events.length === 0 ? (
          <div className="rounded-lg border bg-white p-8 text-center"><BarChart3 className="mx-auto size-10 text-slate-400" /><h3 className="mt-4 text-xl font-bold">No elections to show yet</h3><p className="mt-2 text-sm text-slate-600">Published elections will appear here.</p></div>
        ) : (
          <div className="space-y-12">
            {events.map((event) => {
              const status = eventStatus(event);
              const eventVotes = event.races.reduce((sum, race) => sum + race.turnout, 0);
              return (
                <article key={event.id} aria-labelledby={`event-${event.id}`}>
                  <div className="mb-5 border-b-2 border-[#07111f] pb-5">
                    <div className="flex flex-wrap items-center gap-3"><span className={`rounded-full px-3 py-1 text-sm font-bold ${status.className}`}>{status.label}</span><span className="text-sm text-slate-600">{eventTiming(event)}</span></div>
                    <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                      <div><h3 id={`event-${event.id}`} className="text-2xl font-bold">{event.title}</h3><div className="mt-2 flex items-center gap-2 text-sm text-slate-600"><MapPin className="size-4 shrink-0" />{event.geographicScope}</div>{event.description ? <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">{event.description}</p> : null}</div>
                      <div className="shrink-0 sm:text-right"><div className="text-2xl font-bold tabular-nums">{eventVotes.toLocaleString("en-NG")}</div><div className="text-sm text-slate-600">votes across {event.races.length} {event.races.length === 1 ? "contest" : "contests"}</div></div>
                    </div>
                  </div>

                  <div className="grid gap-5 lg:grid-cols-2">
                    {event.races.map((race) => {
                      const candidates = [...race.candidates].sort((a, b) => b.votes - a.votes);
                      return (
                        <section key={race.id} className="border border-slate-200 bg-white p-5 shadow-sm">
                          <div className="mb-5 flex items-start justify-between gap-4"><div><h4 className="font-bold">{race.title}</h4><p className="mt-1 text-sm text-slate-500">{race.turnout.toLocaleString("en-NG")} votes counted</p></div><Vote className="size-5 shrink-0 text-[#008753]" /></div>
                          <div className="space-y-5">
                            {candidates.map((candidate, index) => {
                              const percent = race.turnout ? candidate.votes / race.turnout * 100 : 0;
                              return (
                                <div key={candidate.id}>
                                  <div className="mb-2 flex items-end justify-between gap-4">
                                    <div className="min-w-0"><div className="truncate font-semibold">{candidate.fullName}</div><div className="text-xs text-slate-500">{candidate.partyId?.abbreviation ?? "Independent"}{index === 0 && candidate.votes > 0 ? " - Leading" : ""}</div></div>
                                    <div className="shrink-0 text-right"><div className="font-bold tabular-nums">{candidate.votes.toLocaleString("en-NG")}</div><div className="text-xs text-slate-500">{percent.toFixed(1)}% of votes</div></div>
                                  </div>
                                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100" aria-label={`${candidate.fullName}: ${percent.toFixed(1)} percent`}><div className="h-full rounded-full" style={{ width: `${percent}%`, backgroundColor: candidate.partyId?.color ?? "#008753" }} /></div>
                                </div>
                              );
                            })}
                          </div>
                          <Link href={`/elections/${event.id}`} className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#007649]">View full results <ArrowRight className="size-4" /></Link>
                        </section>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
