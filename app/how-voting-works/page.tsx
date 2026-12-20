import { PublicHeader, Footer } from "@/components/portal";
export default async function HowPage() {
  return (
    <>
      <PublicHeader />
      <main id="main-content" className="portal-container py-12">
        <p className="eyebrow">A guide to participation</p>
        <h1 className="page-title">How voting works</h1>
        <p className="mt-4 max-w-2xl leading-7 text-slate-600">
          The prototype connects register validation, race eligibility, ballot
          submission, and controlled result publication.
        </p>
        <ol className="my-9 grid gap-5 md:grid-cols-2">
          {[
            [
              "Activate your account",
              "An administrator first adds your record to the electoral register. Match your Voter ID and registered full name, then create a password. Activation cannot create a new electoral identity.",
            ],
            [
              "Generate a card and verify eligibility",
              "The server checks your active, verified record and geographic scope, including state, constituency, LGA or area council, and ward.",
            ],
            [
              "Choose an eligible race",
              "My Elections shows the races available to you. You can participate once in each legitimate race, including several races within an election.",
            ],
            [
              "Select, review, and confirm",
              "All candidates receive equal ballot treatment. Review your choice and explicitly confirm before submitting. A successful ballot cannot be changed.",
            ],
            [
              "Check participation",
              "The application records participation separately from the candidate selection. Your account shows only the race, date, and submission status.",
            ],
            [
              "Follow live vote counts",
              "The system aggregates stored ballots. Provisional candidate counts are public during voting and update live as votes arrive. Final results require closed voting and administrator publication.",
            ],
          ].map(([title, body], i) => (
            <li key={title} className="portal-panel">
              <p className="eyebrow">Step {i + 1}</p>
              <h2 className="mt-3 text-xl font-semibold">{title}</h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">{body}</p>
            </li>
          ))}
        </ol>
      </main>
      <Footer />
    </>
  );
}
