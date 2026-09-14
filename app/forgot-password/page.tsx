import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { PublicHeader, Footer } from "@/components/portal";

export default function ForgotPasswordPage() {
  return (
    <>
      <PublicHeader />
      <main id="main-content" className="portal-container py-12">
        <div className="mx-auto max-w-md">
          <p className="eyebrow">Account recovery</p>
          <h1 className="page-title">Forgot your password?</h1>
          <p className="mb-7 mt-4 leading-7 text-slate-600">
            Enter your account email address and we will send you a password reset link.
          </p>
          <section className="portal-panel"><ForgotPasswordForm /></section>
        </div>
      </main>
      <Footer />
    </>
  );
}
