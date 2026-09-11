import type { Metadata } from "next";
import { Landmark, ShieldCheck } from "@/components/ui/icons";

import { VoterVerificationForm } from "@/components/registration/voter-verification-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Verify Voter Information",
  description: "Verify your identity against the electoral register before activating your voting account.",
};

export default function RegisterPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-white px-4 py-10 sm:px-6 sm:py-14">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-[#008753]" />
      <div aria-hidden="true" className="absolute inset-x-0 top-1.5 h-36 bg-linear-to-b from-emerald-50/80 to-transparent" />

      <div className="relative w-full max-w-[500px]">
        <header className="mb-7 text-center">
          <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-[#008753] shadow-sm ring-4 ring-white">
            <Landmark className="size-8" strokeWidth={1.8} aria-hidden="true" />
          </div>
          <p className="text-xs font-bold tracking-[0.22em] text-[#007649] uppercase">National Electoral Portal</p>
          <p className="mt-1 text-xs text-slate-500">Official voter services</p>
        </header>

        <Card className="border-slate-200/90 shadow-[0_18px_50px_-24px_rgba(15,23,42,0.28)]">
          <CardHeader className="border-b border-slate-100 px-5 pb-6 text-center sm:px-8 sm:pt-8">
            <CardTitle className="text-2xl leading-tight text-slate-950 sm:text-[1.75rem]">Verify Your Voter Information</CardTitle>
            <CardDescription className="mx-auto max-w-md leading-6">
              Enter your Voter ID and full name to verify your identity before creating your voting account.
            </CardDescription>
          </CardHeader>

          <CardContent className="px-5 pt-6 sm:px-8 sm:pb-8">
            <VoterVerificationForm />
          </CardContent>
        </Card>

        <Card className="mt-5 flex-row items-start gap-3 border-emerald-200/80 bg-emerald-50/60 p-4 shadow-none">
          <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-[#008753] ring-1 ring-emerald-200">
            <ShieldCheck className="size-4.5" aria-hidden="true" />
          </div>
          <p className="text-xs leading-5 text-slate-600">
            <span className="font-semibold text-slate-800">Secure verification. </span>
            Your information is encrypted and used only to verify your identity. We do not share your personal information.
          </p>
        </Card>

          <p className="mt-6 text-center text-xs text-slate-400">Authorized access only &middot; Electoral Commission</p>
      </div>
    </main>
  );
}
