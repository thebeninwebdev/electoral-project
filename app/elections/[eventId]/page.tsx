import Link from "next/link";
import { LiveResults } from "@/components/elections/live-results";
import { notFound } from "next/navigation";
import { PublicHeader, Footer, Status } from "@/components/portal";
import { resultCutoff } from "@/lib/elections/result-window";
import { getStoredElectionResults } from "@/lib/elections/service";
import { isLegacyDemoEvent } from "@/lib/elections/catalogue";
import { formatElectionTime } from "@/lib/elections/format";
export const dynamic = "force-dynamic";
export default async function ElectionPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const cutoff = resultCutoff();
  const { eventId } = await params;
  const event = (await getStoredElectionResults(cutoff)).find(
    (e) => e.id === eventId,
  );
  if (!event) notFound();
  return (
    <>
      <PublicHeader />
      <main id="main-content" className="portal-container py-12">
        <Link href="/elections" className="text-sm text-emerald-800">
          Back to Election centre
        </Link>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <p className="eyebrow">
            {event.category} - {event.geographicScope}
          </p>
          <Status value={event.effectiveStatus} />
        </div>
        <h1 className="page-title">{event.title}</h1>
        <p className="mt-4 max-w-3xl leading-7 text-slate-600">
          {event.description}
        </p>
        {event.isDemo && (
          <p className="mt-3 text-sm text-amber-800">
            Demonstration data - candidates and geography are for academic
            evaluation.
          </p>
        )}
        {isLegacyDemoEvent(event) ? (
          <div className="portal-panel my-8">Voting is closed. Eligible demo voters can simulate voting without changing the original results.</div>
        ) : <div className="portal-panel my-8 grid gap-5 sm:grid-cols-2">
          <div>
            <p className="eyebrow">Opens</p>
            <p className="mt-2">{formatElectionTime(event.startTime)}</p>
          </div>
          <div>
            <p className="eyebrow">Closes</p>
            <p className="mt-2">{formatElectionTime(event.endTime)}</p>
          </div>
        </div>}
        {event.isDemo && event.effectiveStatus === "completed" && <Link href="/dashboard" className="portal-button mb-8 inline-flex">Simulate voting</Link>}
        <h2 className="mb-5 text-2xl font-semibold">Electoral races</h2>
        <LiveResults initialCutoff={cutoff.toISOString()} initialEvents={[event]} eventId={eventId} />
      </main>
      <Footer />
    </>
  );
}
