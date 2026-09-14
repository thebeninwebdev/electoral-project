import { PublicHeader, Footer } from "@/components/portal";
import { LiveResults } from "@/components/elections/live-results";
import { getStoredElectionResults } from "@/lib/elections/service";
export const dynamic = "force-dynamic";
export default async function ResultsPage() {
 const data = await getStoredElectionResults().catch(() => null);
 return <><PublicHeader/><main id="main-content" className="portal-container py-12">
  <p className="eyebrow">Public election counts</p><h1 className="page-title">Live vote counts</h1>
  <p className="mb-8 mt-4 max-w-2xl leading-7 text-slate-600">Follow candidate totals for every active election before collation. No sign-in required. Counts are provisional until reviewed and published as final results.</p>
  <LiveResults initialEvents={data}/>
 </main><Footer/></>;
}
