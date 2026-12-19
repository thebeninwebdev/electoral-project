import Link from "next/link";
import { PortalHeader, Footer } from "@/components/portal";
import {
  DemoElectionCentre,
  DemoElectionResults,
} from "@/components/simulation/demo-election-centre";
import { getRollingDemoElections } from "@/lib/simulation/demo-data";

export const dynamic = "force-dynamic";

export default function HomePage() {
  // The portfolio homepage intentionally never queries MongoDB or sessions.
  // The original database-backed elections remain available on their own pages.
  const examples = getRollingDemoElections();
  const stats = [
    ["Open example", examples.filter((e) => e.effectiveStatus === "ongoing").length],
    ["Upcoming example", examples.filter((e) => e.effectiveStatus === "scheduled").length],
    ["Completed example", examples.filter((e) => e.effectiveStatus === "completed").length],
  ];

  return (
    <>
      <PortalHeader practice />
      <main id="main-content">
        <section className="portal-header border-t border-white/10">
          <div className="portal-container grid gap-12 py-14 lg:grid-cols-[1.35fr_1fr] lg:py-20">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
                Western Delta University · Academic prototype
              </p>
              <h1 className="mt-5 max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
                Explore a fictional election, any time
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-slate-300">
                Learn how the undergraduate voting project works. Select a
                fictional candidate, review a ballot, attempt a second vote and
                study a completed example without creating an account.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/simulation" className="portal-button">
                  Try the interactive simulation
                </Link>
                <Link href="#example-results" className="portal-secondary">
                  View fictional results
                </Link>
                <Link href="/elections" className="portal-secondary">
                  View original election records
                </Link>
              </div>
              <p className="mt-7 text-xs text-slate-300">
                Educational scenarios only · All candidates and votes are fabricated · Not affiliated with INEC.
              </p>
            </div>
            <aside className="self-center border border-white/20">
              <div className="flex items-center justify-between border-b border-white/20 px-5 py-4">
                <h2 className="text-sm font-semibold">Simulation scenarios</h2>
                <span className="text-xs text-emerald-200">Always available</span>
              </div>
              <dl className="divide-y divide-white/15">
                {stats.map(([label, count]) => (
                  <div key={label} className="flex items-center justify-between px-5 py-5">
                    <dt className="text-sm text-slate-300">{label}</dt>
                    <dd className="text-3xl font-semibold tabular-nums">
                      {count}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="border-t border-white/20 px-5 py-4 text-xs leading-6 text-slate-300">
                These figures count built-in fictional examples, not live or
                recorded elections. Their illustrative dates advance automatically.
              </p>
            </aside>
          </div>
        </section>
        <section className="portal-container py-14">
          <DemoElectionCentre elections={examples} />
        </section>
        <section className="portal-container pb-14">
          <DemoElectionResults />
        </section>
        <section className="border-y border-slate-200 bg-white">
          <div className="portal-container py-14">
            <p className="eyebrow">Original research implementation</p>
            <h2 className="mt-3 text-2xl font-semibold">
              Explore the database-backed project separately
            </h2>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600">
              The original 2026 system supports authenticated voters, scheduled
              elections and MongoDB-backed results. Those records require a
              working database and valid election windows. The fictional
              scenarios above are deliberately independent and never insert,
              edit or reset original ballots.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/elections" className="portal-button">
                Original election notices
              </Link>
              <Link href="/results" className="portal-secondary text-emerald-950">
                Original recorded results
              </Link>
            </div>
          </div>
        </section>
        <section className="portal-container py-14">
          <div className="portal-panel grid gap-5 md:grid-cols-2">
            <div>
              <p className="eyebrow">Research and verification</p>
              <h2 className="mt-3 text-2xl font-semibold">
                Designed to be understood, open about limitations
              </h2>
            </div>
            <div>
              <p className="text-sm leading-7 text-slate-600">
                The original project checks access and electoral eligibility
                on the server. Its database uniqueness rules prevent duplicate
                participation records. The educational simulation demonstrates
                the interface only; a browser-local check is not a security
                guarantee or evidence of election integrity.
              </p>
              <Link className="mt-4 inline-block font-semibold text-emerald-800" href="/security">
                Explore security and privacy limitations
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
