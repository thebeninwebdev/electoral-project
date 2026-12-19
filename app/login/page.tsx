import { LoginForm } from "@/components/auth/login-form";
import Link from "next/link";
import { PublicHeader, Footer } from "@/components/portal";
export default async function LoginPage() {
  return (
    <>
      <PublicHeader />
      <main id="main-content" className="portal-container py-12">
        <div className="mx-auto max-w-md">
          <p className="eyebrow">Account access</p>
          <h1 className="page-title">Welcome back</h1>
          <p className="mb-7 mt-4 leading-7 text-slate-600">
            Enter the voter ID on your fictional card and your password. Existing research accounts can still use their email address.
          </p>
          <section className="portal-panel">
            <LoginForm />
          </section>
          <p className="mt-5 text-sm text-slate-600">New visitor? <Link href="/voter-card" className="font-semibold text-emerald-800 underline">Generate a fictional voter card</Link> first.</p>
        </div>
      </main>
      <Footer />
    </>
  );
}
