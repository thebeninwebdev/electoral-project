import Link from "next/link";
import { VoterVerificationForm } from "@/components/registration/voter-verification-form";
import { PublicHeader, Footer } from "@/components/portal";
export default async function RegisterPage() {
  return (
    <>
      <PublicHeader />
      <main
        id="main-content"
        className="portal-container grid gap-10 py-12 lg:grid-cols-2"
      >
        <section>
          <p className="eyebrow">Voter account activation</p>
          <h1 className="page-title">
            Activate your fictional voter card.
            <br />
            Explore eligible elections.
          </h1>
          <p className="mt-5 max-w-lg leading-7 text-slate-600">
            Generate a fictional voter card first, or use an existing research-register record. Account activation matches your voter ID and full name, and also checks the card activation code for newly generated demo cards.
          </p>
          <Link href="/voter-card" className="portal-button mt-6 inline-flex">Generate a demo voter card</Link>
          <ol className="mt-7 space-y-4 text-sm">
            <li>1. Enter your registered voter credentials.</li>
            <li>2. Create and confirm a password.</li>
            <li>3. The server validates and activates your account.</li>
          </ol>
          <p className="mt-7 max-w-lg text-sm leading-7 text-slate-600">
            After activation, sign in with your demo voter ID and password. Existing research accounts may also use their registered email address.
          </p>
          <Link
            className="mt-5 inline-block text-emerald-800 underline"
            href="/security"
          >
            How register verification works
          </Link>
        </section>
        <section className="portal-panel">
          <h2 className="mb-6 text-xl font-semibold">Activate voter account</h2>
          <VoterVerificationForm />
        </section>
      </main>
      <Footer />
    </>
  );
}
