import Link from "next/link";
import { PublicHeader, Footer } from "@/components/portal";
import { getStoredElectionResults } from "@/lib/elections/service";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const records = await getStoredElectionResults().catch(() => null);
  const fictional = (records ?? []).filter((event) => event.isDemo);
  const races = fictional.flatMap((event) => event.races);
  const published = races.filter((race) => race.resultState === "published");
  const presidential = published.find((race) => race.office === "PRESIDENT");
  const candidates = presidential?.candidates ?? [];
  const total = presidential?.turnout ?? 0;
  const stats = [
    ["Fictional elections", fictional.length],
    ["Geographic races", races.length],
    ["Published sample results", published.length],
  ] as const;

  return (
    <>
      <PublicHeader />
      <main id="main-content">
        <section className="portal-header border-t border-white/10">
          <div className="portal-container grid gap-12 py-14 lg:grid-cols-[1.3fr_1fr] lg:py-20">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
                Western Delta University · Academic research prototype
              </p>
              <h1 className="mt-5 max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
                A fictional Nigerian electoral system you can explore
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-slate-300">
                Create a demonstration voter card, activate your account, and
                practise an election relevant to your registered location.
                Completed elections can always be replayed without changing their published sample results.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/voter-card" className="portal-button">Create a demo voter card</Link>
                <Link href="/login" className="portal-secondary">Sign in</Link>
                <Link href="#election-results" className="portal-secondary">Explore election results</Link>
              </div>
              <p className="mt-7 text-xs leading-6 text-slate-300">
                All identities, candidates and vote totals are fictional.
                Not affiliated with or operated by INEC. Historical reference: 15 September 2026.
              </p>
            </div>
            <aside className="self-center border border-white/20">
              <h2 className="border-b border-white/20 px-5 py-4 text-sm font-semibold">
                Academic election catalogue
              </h2>
              <dl className="divide-y divide-white/15">
                {stats.map(([label, count]) => (
                  <div key={label} className="flex items-center justify-between px-5 py-5">
                    <dt className="text-sm text-slate-300">{label}</dt>
                    <dd className="text-3xl font-semibold tabular-nums">{count.toLocaleString("en-NG")}</dd>
                  </div>
                ))}
              </dl>
              <p className="border-t border-white/20 px-5 py-4 text-xs leading-6 text-slate-300">
                These counts come from MongoDB, not rolling browser examples. Practice replay votes do not affect the catalogue.
              </p>
            </aside>
          </div>
        </section>

        <section className="portal-container py-14" id="election-results">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="eyebrow">Fixed, fictional research dataset</p>
              <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">
                Published sample election results
              </h2>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
                Results are fabricated, fixed data for academic evaluation.
                They are not Nigerian election returns or votes submitted by real people.
              </p>
            </div>
            <Link href="/results" className="portal-button">Browse all results</Link>
          </div>
          {presidential ? (
            <div className="portal-panel">
              <h3 className="text-xl font-semibold">{presidential.title}</h3>
              <p className="mt-2 text-sm text-slate-600">
                Fictional 15 September 2026 scenario · {total.toLocaleString("en-NG")} illustrative votes
              </p>
              <div className="mt-8 space-y-6">
                {candidates.map((candidate) => {
                  const percent = total ? (candidate.votes / total) * 100 : 0;
                  return (
                    <div key={candidate.id}>
                      <div className="flex flex-wrap justify-between gap-3 text-sm">
                        <span className="font-semibold">{candidate.fullName}</span>
                        <span>{candidate.votes.toLocaleString("en-NG")} sample votes · {percent.toFixed(1)}%</span>
                      </div>
                      <div className="mt-2 h-2 bg-slate-100" aria-hidden="true">
                        <div className="h-full bg-emerald-700" style={{ width: percent + "%" }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="portal-panel">
              <h3 className="font-semibold">Fictional results are not yet available</h3>
              <p className="mt-3 text-sm leading-7 text-slate-600">
                The research dataset has not been imported or the database cannot be reached.
                No results will be invented when database records are unavailable.
              </p>
            </div>
          )}
        </section>

        <section className="border-y border-slate-200 bg-white">
          <div className="portal-container grid gap-6 py-14 md:grid-cols-3">
            {[
              ["01", "Generate a fictional voter card", "Select your Nigerian state and local council. Receive an invented demo ID and private activation code.", "/voter-card", "Generate card"],
              ["02", "Activate your voting account", "Use the issued card details, set a password, and sign in with the demo voter ID.", "/register", "Activate account"],
              ["03", "Replay a completed election", "Open eligible elections in your dashboard and practise voting without changing historical results.", "/dashboard", "Go to dashboard"],
            ].map(([number, title, description, href, cta]) => (
              <article key={number} className="portal-panel">
                <p className="eyebrow">Step {number}</p>
                <h3 className="mt-3 text-lg font-semibold">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">{description}</p>
                <Link href={href} className="mt-5 inline-block font-semibold text-emerald-800 underline">{cta}</Link>
              </article>
            ))}
          </div>
        </section>
        <section className="portal-container py-14">
          <div className="portal-panel grid gap-5 md:grid-cols-2">
            <div>
              <p className="eyebrow">Research integrity</p>
              <h2 className="mt-3 text-2xl font-semibold">What this prototype demonstrates</h2>
            </div>
            <div>
              <p className="text-sm leading-7 text-slate-600">
                The system demonstrates location-scoped voter eligibility, account activation,
                ballot review, server-side duplicate participation checks, and election lifecycle controls.
                It is not a certified electoral platform: fictional identity creation does not establish
                a person&apos;s legal identity, and the original implementation has documented ballot privacy limitations.
              </p>
              <Link href="/security" className="mt-4 inline-block font-semibold text-emerald-800 underline">
                Read the security and research limitations
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
