import Link from "next/link";
import { LiveResults } from "@/components/elections/live-results";
import { PublicHeader, Footer, EmptyState } from "@/components/portal";
import { EventCentre } from "@/components/elections/event-centre";
import { getStoredElectionResults } from "@/lib/elections/service";
import { getSession } from "@/lib/auth/authorization";
export const dynamic = "force-dynamic";
export default async function HomePage() {
  const [session, data] = await Promise.all([
    getSession().catch(() => null),
    getStoredElectionResults().catch(() => null),
  ]);
  const events = data ?? [];
  const stats = [
    [
      "Open elections",
      events.filter((e) => e.effectiveStatus === "ongoing").length,
    ],
    [
      "Upcoming",
      events.filter((e) => e.effectiveStatus === "scheduled").length,
    ],
    [
      "Completed",
      events.filter((e) => e.effectiveStatus === "completed").length,
    ],
  ];
  return (
    <>
      <PublicHeader />
      <main id="main-content">
        <section className="portal-header border-t border-white/10">
          <div className="portal-container grid gap-12 py-14 lg:grid-cols-[1.35fr_1fr] lg:py-20">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
                Nigerian electoral processes
              </p>
              <h1 className="mt-5 max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
                Every election.
                <br />Every vote counted.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-slate-300">
                Explore a secure-voting research prototype through an always-available fictional election simulation. Separately, examine recorded election results and the documented engineering limitations.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/simulation" className="portal-button">
                  Try the interactive simulation
                </Link>
                <Link href="/results" className="portal-secondary">
                  Explore stored election results
                </Link>
                <Link href={session ? "/dashboard" : "/register"} className="portal-secondary">
                  {session ? "Go to your dashboard" : "Activate voter account"}
                </Link>
              </div>
              <p className="mt-7 text-xs text-slate-300">
                Academic prototype - not affiliated with INEC.
              </p>
            </div>
            <aside className="self-center border border-white/20">
              <div className="flex items-center justify-between border-b border-white/20 px-5 py-4">
                <h2 className="text-sm font-semibold">Election centre</h2>
                <span className="text-xs text-slate-300">
                  {data ? "Database records" : "Temporarily unavailable"}
                </span>
              </div>
              <dl className="divide-y divide-white/15">
                {stats.map(([label, count]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between px-5 py-5"
                  >
                    <dt className="text-sm text-slate-300">{label}</dt>
                    <dd className="text-3xl font-semibold tabular-nums">
                      {data ? count : "Unavailable"}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="border-t border-white/20 px-5 py-4 text-xs leading-6 text-slate-300">
                Public counts update live as votes arrive. Live standings are provisional until final publication.
              </p>
            </aside>
          </div>
        </section>
        <section className="portal-container py-14"><h2 className="mb-3 text-3xl font-semibold">Live election counts</h2><p className="mb-6 text-slate-600">All active elections, before collation. These are provisional counts, not declared winners.</p><LiveResults initialEvents={data} activeOnly /></section>
        <section className="portal-container py-14">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Election notices</p>
              <h2 className="mt-2 text-3xl font-semibold">
                Find your next election
              </h2>
            </div>
            <Link href="/elections" className="font-semibold text-emerald-800">
              All elections
            </Link>
          </div>
          {data ? (
            <EventCentre events={events.slice(0, 6)} />
          ) : (
            <EmptyState title="Election information is temporarily unavailable">
              Please try again shortly. Account access remains available above.
            </EmptyState>
          )}
        </section>
        <section className="border-y border-slate-200 bg-white">
          <div className="portal-container py-14">
            <p className="eyebrow">From register to result</p>
            <h2 className="mt-3 text-3xl font-semibold">
              A clear process at every step
            </h2>
            <div className="mt-8 grid gap-8 md:grid-cols-3">
              {[
                [
                  "01",
                  "Verify your account",
                  "Only an active, unclaimed record in the electoral register can activate a voter account.",
                ],
                [
                  "02",
                  "Review and cast",
                  "Your registered geography determines eligible races. Review your choice before confirming.",
                ],
                [
                  "03",
                  "Confirm participation",
                  "See submission status without revealing your choice. Watch provisional counts before final publication.",
                ],
              ].map(([n, title, body]) => (
                <div key={n}>
                  <span className="font-mono text-sm text-emerald-800">
                    {n}
                  </span>
                  <h3 className="mt-3 text-lg font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-7 text-slate-600">
                    {body}
                  </p>
                </div>
              ))}
            </div>
            <Link
              href="/how-voting-works"
              className="mt-8 inline-block font-semibold text-emerald-800"
            >
              Understand the voting process
            </Link>
          </div>
        </section>
        <section className="portal-container py-14">
          <div className="portal-panel grid gap-5 md:grid-cols-2">
            <div>
              <p className="eyebrow">Security & verification</p>
              <h2 className="mt-3 text-2xl font-semibold">
                Designed to be understood.
                <br />
                Open about its limits.
              </h2>
            </div>
            <div>
              <p className="text-sm leading-7 text-slate-600">
                Server-side checks enforce access, electoral eligibility, and
                voting windows. Database uniqueness prevents repeat
                participation. This is an academic demonstration, not a
                production national voting service.
              </p>
              <Link
                className="mt-4 inline-block font-semibold text-emerald-800"
                href="/security"
              >
                Explore the architecture
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
