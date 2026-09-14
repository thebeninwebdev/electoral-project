import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { PublicHeader, Footer } from "@/components/portal";

export const metadata: Metadata = {
  title: "Reset password",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[]; error?: string | string[] }>;
}) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : undefined;
  return (
    <>
      <PublicHeader />
      <main id="main-content" className="portal-container py-12">
        <div className="mx-auto max-w-md">
          <p className="eyebrow">Account recovery</p>
          <h1 className="page-title">Reset your password</h1>
          <p className="mb-7 mt-4 leading-7 text-slate-600">Choose and confirm a new password for your account.</p>
          <section className="portal-panel">
            <ResetPasswordForm token={token} invalid={Boolean(params.error)} />
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
