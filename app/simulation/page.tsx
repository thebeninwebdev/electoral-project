import type { Metadata } from "next";
import { PortalHeader, Footer } from "@/components/portal";
import { EvergreenVotingSimulation } from "@/components/simulation/evergreen-voting-simulation";

export const metadata: Metadata = {
  title: "Interactive Voting Simulation",
  description:
    "Explore a fictional, evergreen election walkthrough. This educational sandbox is not a real vote or security certification.",
};

export default function SimulationPage() {
  return (
    <>
      <PortalHeader practice />
      <main id="main-content" className="portal-container py-12">
        <p className="eyebrow">Western Delta University · Computer Science</p>
        <h1 className="page-title">Presidential voting simulation</h1>
        <p className="mt-3 max-w-3xl leading-7 text-slate-700">
          Explore a ballot, confirm your choice and try voting twice. You can
          restart at any time, even when the original elections have closed.
        </p>
        <p
          className="mt-4 border-l-4 border-amber-500 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950"
          role="note"
        >
          <strong>Academic exercise only.</strong> All candidates, platforms and
          results are fictional. This site has no affiliation with INEC.
        </p>
        <EvergreenVotingSimulation />
        <section className="portal-panel mt-8">
          <h2 className="text-xl font-semibold">How the two systems differ</h2>
          <div className="mt-4 grid gap-5 text-sm leading-7 text-slate-700 md:grid-cols-2">
            <div>
              <h3 className="font-semibold text-slate-900">
                2026 undergraduate project
              </h3>
              <p>
                The server checks identity, race eligibility and election dates.
                A unique MongoDB index limits each voter to one participation
                record per race. A shared receipt can link participation to a
                ballot, so secrecy is limited.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">
                Later interactive walkthrough
              </h3>
              <p>
                This tab stores a practice choice locally. Anyone with access to
                the tab can view, change or clear it. The duplicate check
                demonstrates the interface only. It cannot guarantee ballot
                secrecy, integrity or one vote per person.
              </p>
            </div>
          </div>
          <a
            className="mt-4 inline-block font-semibold text-emerald-800 underline"
            href="/security"
          >
            Read the prototype’s security and privacy limitations
          </a>
        </section>
      </main>
      <Footer />
    </>
  );
}
