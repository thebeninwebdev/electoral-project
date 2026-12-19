import { Suspense } from "react";
import { PortalHeader, Footer, EmptyState } from "@/components/portal";
import { LiveResults } from "@/components/elections/live-results";
import { DemoElectionResults } from "@/components/simulation/demo-election-centre";
import { getStoredElectionResults } from "@/lib/elections/service";

export const dynamic = "force-dynamic";

async function OriginalElectionResults() {
  const data = await getStoredElectionResults().catch(() => null);
  if (!data) {
    return (
      <EmptyState title="Original election counts unavailable">
        This section needs the research database. The example totals above
        remain available and are not a substitute for recorded votes.
      </EmptyState>
    );
  }
  return <LiveResults initialEvents={data} />;
}

export default function ResultsPage() {
  return (
    <>
      <PortalHeader practice />
      <main id="main-content" className="portal-container py-12">
        <p className="eyebrow">Public election counts · Academic demonstration</p>
        <h1 className="page-title">How election results are presented</h1>
        <p className="mt-4 max-w-3xl leading-7 text-slate-600">
          Start with an always-available fictional tally, then explore the
          original research system's database-backed counts separately.
        </p>
        <div className="mt-8">
          <DemoElectionResults />
        </div>
        <section aria-labelledby="original-results-title" className="mt-14">
          <p className="eyebrow">Separate · Live database</p>
          <h2 id="original-results-title" className="mt-2 text-2xl font-semibold">
            Original recorded election counts
          </h2>
          <p className="mb-7 mt-3 max-w-3xl text-sm leading-7 text-slate-600">
            These counts are based on original election records, not the
            fictional 357-vote example. If the database is unavailable, no
            recorded results are invented or substituted.
          </p>
          <Suspense
            fallback={
              <p className="portal-panel" role="status">
                Loading original recorded results…
              </p>
            }
          >
            <OriginalElectionResults />
          </Suspense>
        </section>
      </main>
      <Footer />
    </>
  );
}
