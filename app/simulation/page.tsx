import type { Metadata } from "next";
import { PublicHeader, Footer } from "@/components/portal";
import { EvergreenVotingSimulation } from "@/components/simulation/evergreen-voting-simulation";

export const metadata: Metadata = {
  title: "Interactive Voting Simulation",
  description: "Explore a fictional, evergreen election walkthrough. This educational sandbox is not a real vote or security certification.",
};

export default function SimulationPage() {
  return (
    <>
      <PublicHeader />
      <main id="main-content" className="portal-container py-12">
        <p className="eyebrow">Interactive academic demonstration</p>
        <h1 className="page-title">Try the voting simulation</h1>
        <p className="mt-4 max-w-3xl text-base leading-8 text-slate-600">
          Explore a fictional presidential ballot, review a choice, cast one
          sample vote, and test what happens when you try to vote again.
          The simulation has no election date and remains usable even when
          the separate, database-backed elections have closed.
        </p>
        <div className="mt-6 rounded border border-amber-300 bg-amber-50 px-5 py-4 text-sm leading-7 text-amber-950" role="note">
          <strong>Simulation only.</strong> All candidates and results are fictional.
          This browser-based walkthrough stores no real votes and does not use
          the authenticated, database-backed voting system. The duplicate-vote
          demonstration is a local interface rule, not proof of electoral
          security, cryptographic anonymity, or national-election readiness.
        </div>
        <EvergreenVotingSimulation />
        <section className="portal-panel mt-10">
          <h2 className="text-xl font-semibold">What this demonstration does — and does not — establish</h2>
          <div className="mt-5 grid gap-6 text-sm leading-7 text-slate-600 md:grid-cols-2">
            <div>
              <h3 className="font-semibold text-slate-900">You can explore</h3>
              <p className="mt-2">Ballot selection, explicit review and confirmation, fictional results,
              and a one-vote-per-browser-session interface demonstration. Resetting
              creates a fresh learning session without affecting anyone else.</p>
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">You cannot verify here</h3>
              <p className="mt-2">Real identity proofing, server-enforced duplicate prevention,
              ballot secrecy, independent tally verification, or production-grade
              availability. Those require separate engineering tests and external scrutiny.</p>
            </div>
          </div>
          <p className="mt-5 text-sm leading-7 text-slate-600">
            Read the <a className="font-semibold text-emerald-800 underline" href="/security">security disclosures</a>
            {" "}for the original research prototype and its documented limitations.
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
