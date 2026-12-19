import Link from "next/link";
import { Suspense } from "react";
import { PortalHeader, Footer, EmptyState } from "@/components/portal";
import { EventCentre } from "@/components/elections/event-centre";
import { DemoElectionCentre } from "@/components/simulation/demo-election-centre";
import { getRollingDemoElections } from "@/lib/simulation/demo-data";
import { getStoredElectionResults } from "@/lib/elections/service";

export const dynamic = "force-dynamic";

async function OriginalElectionRecords({ status }: { status?: string }) {
  const data = await getStoredElectionResults().catch(() => null);
  if (!data) {
    return (
      <EmptyState title="Original election records unavailable">
        The authenticated research system requires a working database. The
        fictional election examples above remain available independently.
      </EmptyState>
    );
  }
  const events = data.filter(
    (event) => !status || event.effectiveStatus === status,
  );
  return <EventCentre events={events} />;
}

export default async function ElectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const examples = getRollingDemoElections().filter(
    (event) => !status || event.effectiveStatus === status,
  );

  return (
    <>
      <PortalHeader practice />
      <main id="main-content" className="portal-container py-12">
        <p className="eyebrow">Public election centre · Academic demonstration</p>
        <h1 className="page-title">Election examples and research records</h1>
        <p className="mt-4 max-w-3xl leading-7 text-slate-600">
          Explore fictional election timelines at any time, then inspect
          original database-backed records separately. The examples are not
          connected to a real election or the electoral register.
        </p>
        <nav
          aria-label="Filter elections by stage"
          className="my-8 flex flex-wrap gap-3"
        >
          {[
            ["", "All stages"],
            ["ongoing", "Open"],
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
        <DemoElectionCentre elections={examples} />
        <section aria-labelledby="original-elections-title" className="mt-14">
          <p className="eyebrow">Separate · Live database</p>
          <h2 id="original-elections-title" className="mt-2 text-2xl font-semibold">
            Original research election records
          </h2>
          <p className="mb-6 mt-3 text-sm leading-7 text-slate-600">
            These are fetched from the undergraduate system, not generated
            examples. They may be empty after their voting windows close, or
            unavailable when the database is offline.
          </p>
          <Suspense
            fallback={
              <p className="portal-panel" role="status">
                Loading original election records…
              </p>
            }
          >
            <OriginalElectionRecords status={status} />
          </Suspense>
        </section>
      </main>
      <Footer />
    </>
  );
}
