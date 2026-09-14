import { PublicHeader, Footer } from "@/components/portal";
export default async function AboutPage() {
  return (
    <>
      <PublicHeader />
      <main id="main-content" className="portal-container py-12">
        <p className="eyebrow">Final-year Computer Science project</p>
        <h1 className="page-title">About the project</h1>
        <p className="mt-5 max-w-3xl text-xl leading-8">
          Design and implementation of a secure online voting system for
          Nigerian electoral processes.
        </p>
        <p className="mt-5 max-w-3xl leading-7 text-slate-600">
          The project explores how an integrated electronic system can connect
          voter registration, eligibility checks, electoral administration,
          voting, and result reporting. Its scope is an academic demonstration,
          not an operational government election service.
        </p>
        <div className="my-9 grid gap-5 md:grid-cols-3">
          {[
            [
              "Input",
              "Electoral-register information, election configuration, geographic scopes, candidates, and voter selections.",
            ],
            [
              "Processing",
              "Register matching, authentication, eligibility validation, lifecycle checks, duplicate-vote prevention, ballot storage, and aggregation.",
            ],
            [
              "Output",
              "Submission confirmation, participation status, published vote totals and percentages, and administrative audit records.",
            ],
          ].map(([title, body]) => (
            <section className="portal-panel" key={title}>
              <h2 className="text-xl font-semibold">{title}</h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">{body}</p>
            </section>
          ))}
        </div>
        <p className="max-w-3xl leading-7 text-slate-600">
          The included Edo, Lagos, and FCT geography is an incomplete
          demonstration subset. Fictional candidates and sample ballots are
          labelled as demonstration data. The application is not affiliated with
          INEC.
        </p>
      </main>
      <Footer />
    </>
  );
}
