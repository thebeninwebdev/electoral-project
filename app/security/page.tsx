import { PublicHeader, Footer } from "@/components/portal";
export default async function SecurityPage() {
  return (
    <>
      <PublicHeader />
      <main id="main-content" className="portal-container py-12">
        <p className="eyebrow">Security & verification</p>
        <h1 className="page-title">Controls you can examine</h1>
        <p className="mt-4 max-w-3xl leading-7 text-slate-600">
          This academic prototype demonstrates application security controls. It
          has not been independently certified for public elections.
        </p>
        <div className="my-9 grid gap-5 md:grid-cols-2">
          {[
            [
              "Register validation & authentication",
              "Activation requires matching an existing active, unclaimed electoral record. Better Auth manages password authentication and sessions. Register matching is not equivalent to government identity verification or email ownership verification.",
            ],
            [
              "Authorization & eligibility",
              "Administrative mutations require a server-side administrator session. Ballot submission rechecks the voter record, geographic eligibility, candidate membership, and both election and race lifecycle.",
            ],
            [
              "One vote per race",
              "A unique database index on voter and race prevents duplicate participation. On replica sets, participation and ballot writes use a transaction. On standalone MongoDB, a unique reservation is retained if a write cannot be confirmed, preventing a second ballot until reconciliation.",
            ],
            [
              "Ballot privacy limitations",
              "Participation and ballot selections are stored separately but share an internal receipt. A database operator could correlate them. This is not cryptographic anonymity. Candidate selections are excluded from participation views and administrative audit logs.",
            ],
            [
              "Controlled publication",
              "Public totals update every 15 minutes. This makes it harder to link a vote to a person, but a single vote in a quiet period can still reveal a choice. Results remain provisional until voting closes and an administrator publishes them.",
            ],
            [
              "Administrative audit trail",
              "Election, race, candidate, party, voter-register, geography, and publication mutations record the administrator, action, entity, time, and outcome. Logs exclude ballot choices. Database operators can still modify records; the log is not tamper-proof.",
            ],
          ].map(([title, body]) => (
            <section className="portal-panel" key={title}>
              <h2 className="text-xl font-semibold">{title}</h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">{body}</p>
            </section>
          ))}
        </div>
        <section className="portal-panel">
          <h2 className="text-xl font-semibold">
            What remains outside this prototype
          </h2>
          <p className="mt-3 max-w-4xl leading-7 text-slate-600">
            Independent security assessment, coercion resistance, end-to-end
            verifiable ballots, authoritative nationwide boundary data,
            production identity proofing, disaster recovery, and election-scale
            availability require further work. Use demonstration identities for
            evaluation. Deployments must configure HTTPS and protect database
            access; this interface does not prove encryption at rest.
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
