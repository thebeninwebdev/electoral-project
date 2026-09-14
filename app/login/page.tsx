import { LoginForm } from "@/components/auth/login-form";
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
            Sign in with the email on your electoral-register record and your
            account password.
          </p>
          <section className="portal-panel">
            <LoginForm />
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
