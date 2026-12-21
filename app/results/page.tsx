import { PublicHeader, Footer, EmptyState } from "@/components/portal";
import { LiveResults } from "@/components/elections/live-results";
import { isDemoCatalogueEvent } from "@/lib/elections/catalogue";
import { getStoredElectionResults } from "@/lib/elections/service";

export const dynamic = "force-dynamic";
export default async function ResultsPage() {
  const data = await getStoredElectionResults().catch(() => null);
  const fictional = data?.filter(isDemoCatalogueEvent) ?? [];
  return (<>
    <PublicHeader />
    <main id="main-content" className="portal-container py-12">
      <p className="eyebrow">Fictional academic elections</p>
      <h1 className="page-title">Sample Nigerian election results</h1>
      <p className="mt-4 mb-8 max-w-3xl leading-7 text-slate-600">
        Explore original demo-election counts and authored fictional research results.
        These are not actual Nigerian election returns. Practice ballots never change the figures shown here.
      </p>
      {!data ? (
        <EmptyState title="Results temporarily unavailable">
          The research database could not be reached. No fictional substitutes are displayed.
        </EmptyState>
      ) : !fictional.length ? (
        <EmptyState title="Fictional election data has not been imported">
          Published sample results will be available after the one-time guarded database seed.
        </EmptyState>
      ) : <LiveResults initialEvents={fictional} catalogueOnly />}
    </main>
    <Footer />
  </>);
}
