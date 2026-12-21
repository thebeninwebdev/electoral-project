import { PublicHeader, Footer, EmptyState } from "@/components/portal";
import { LiveResults } from "@/components/elections/live-results";
import { isResearchEvent } from "@/lib/elections/catalogue";
import { getStoredElectionResults } from "@/lib/elections/service";

export const dynamic = "force-dynamic";
export default async function ResultsPage() {
  const data = await getStoredElectionResults().catch(() => null);
  const fictional = data?.filter(isResearchEvent) ?? [];
  return (<>
    <PublicHeader />
    <main id="main-content" className="portal-container py-12">
      <p className="eyebrow">Fixed, fictional academic scenario · September 2026</p>
      <h1 className="page-title">Sample Nigerian election results</h1>
      <p className="mt-4 mb-8 max-w-3xl leading-7 text-slate-600">
        These are authored fictional results stored in MongoDB for research demonstration,
        not actual Nigerian election returns or ballots cast by visitors.
        Replaying an election never changes the figures shown here.
      </p>
      {!data ? (
        <EmptyState title="Results temporarily unavailable">
          The research database could not be reached. No fictional substitutes are displayed.
        </EmptyState>
      ) : !fictional.length ? (
        <EmptyState title="Fictional election data has not been imported">
          Published sample results will be available after the one-time guarded database seed.
        </EmptyState>
      ) : <LiveResults initialEvents={fictional} researchOnly />}
    </main>
    <Footer />
  </>);
}
