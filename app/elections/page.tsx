import Link from "next/link";
import { PublicHeader, Footer, EmptyState } from "@/components/portal";
import { EventCentre } from "@/components/elections/event-centre";
import { getStoredElectionResults } from "@/lib/elections/service";
export const dynamic = "force-dynamic";
export default async function ElectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const data = await getStoredElectionResults().catch(() => null);
  const events = (data ?? []).filter(
    (e) => !status || e.effectiveStatus === status,
  );
  return (
    <>
      <PublicHeader />
      <main id="main-content" className="portal-container py-12">
        <p className="eyebrow">Public election centre</p>
        <h1 className="page-title">Elections</h1>
        <p className="mt-4 max-w-2xl leading-7 text-slate-600">
          Explore election notices, voting windows, and published results. Sign
          in to check your personal eligibility.
        </p>
        <nav
          aria-label="Filter elections"
          className="my-8 flex flex-wrap gap-3"
        >
          {[
            ["", "All elections"],
            ["ongoing", "Ongoing"],
            ["scheduled", "Upcoming"],
            ["completed", "Completed"],
          ].map(([value, label]) => (
            <Link
              key={value}
              aria-current={(status ?? "") === value ? "page" : undefined}
              className={
                (status ?? "") === value ? "portal-button" : "portal-secondary"
              }
              href={value ? "/elections?status=" + value : "/elections"}
            >
              {label}
            </Link>
          ))}
        </nav>
        {data ? (
          <EventCentre events={events} />
        ) : (
          <EmptyState title="Election information unavailable">
            Please try again shortly.
          </EmptyState>
        )}
      </main>
      <Footer />
    </>
  );
}
