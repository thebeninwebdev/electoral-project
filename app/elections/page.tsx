import Link from "next/link";
import { PublicHeader, Footer, EmptyState } from "@/components/portal";
import { EventCentre } from "@/components/elections/event-centre";
import { isResearchEvent } from "@/lib/elections/catalogue";
import { getStoredElectionResults } from "@/lib/elections/service";

export const dynamic = "force-dynamic";
export default async function ElectionsPage({ searchParams }: {
  searchParams: Promise<{ category?: string; state?: string }>;
}) {
  const { category, state } = await searchParams;
  const data = await getStoredElectionResults().catch(() => null);
  const events = (data ?? []).filter((event) =>
    isResearchEvent(event) &&
    (!category || event.category === category) &&
    (!state || event.stateKey === state),
  );
  const states = [...new Set((data ?? []).filter(isResearchEvent).map((event) => event.stateKey).filter((value): value is string => typeof value === "string" && value.length > 0))].sort();

  return (<>
    <PublicHeader />
    <main id="main-content" className="portal-container py-12">
      <p className="eyebrow">Nigerian electoral processes Â· Academic demonstration</p>
      <h1 className="page-title">Fictional election catalogue</h1>
      <p className="mt-4 max-w-3xl leading-7 text-slate-600">
        Explore the fixed, database-backed September 2026 research scenario.
        Elections that have ended remain closed, but eligible registered demo voters can replay them.
      </p>
      <form method="get" className="my-8 flex flex-wrap items-end gap-3" aria-label="Filter fictional elections">
        <label className="text-sm font-medium">Election level
          <select name="category" defaultValue={category ?? ""} className="ml-3 rounded border border-slate-300 bg-white p-2">
            <option value="">All levels</option><option value="federal">Federal</option>
            <option value="state">State</option><option value="local">Local council</option>
          </select>
        </label>
        <label className="text-sm font-medium">State
          <select name="state" defaultValue={state ?? ""} className="ml-3 rounded border border-slate-300 bg-white p-2">
            <option value="">All states</option>
            {states.map((value) => <option key={value} value={value}>{value.replaceAll("-", " ")}</option>)}
          </select>
        </label>
        <button type="submit" className="portal-button">Filter elections</button>
        <Link className="text-sm font-semibold text-emerald-800 underline" href="/elections">Clear</Link>
      </form>
      {data ? <EventCentre events={events} /> :
        <EmptyState title="Election catalogue temporarily unavailable">
          Database records could not be loaded. Please try again later.
        </EmptyState>}
      <div className="portal-panel mt-9">
        <h2 className="text-lg font-semibold">Want to practise voting?</h2>
        <p className="mt-2 text-sm text-slate-600">
          Generate a fictional voter card and replay a completed election
          in your geographical area. Replays never modify the published sample records.
        </p>
        <Link href="/voter-card" className="portal-button mt-5 inline-flex">Get a demo voter card</Link>
      </div>
    </main>
    <Footer />
  </>);
}
