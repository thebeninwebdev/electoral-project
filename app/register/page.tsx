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
            Your register record.
            <br />
            Your voting account.
          </h1>
          <p className="mt-5 max-w-lg leading-7 text-slate-600">
            You must already exist in the prototype electoral register. Account
            activation matches your Voter ID and full name to an active,
            unclaimed record.
          </p>
          <ol className="mt-7 space-y-4 text-sm">
            <li>1. Enter your registered voter credentials.</li>
            <li>2. Create and confirm a password.</li>
            <li>3. The server validates and activates your account.</li>
          </ol>
          <p className="mt-7 max-w-lg text-sm leading-7 text-slate-600">
            Use the email held on your register record to sign in after
            activation. If you do not know it or your details do not match,
            contact the project administrator.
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
