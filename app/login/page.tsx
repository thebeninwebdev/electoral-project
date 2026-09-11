import type { Metadata } from "next";
import { Landmark } from "@/components/ui/icons";

import { LoginForm } from "@/components/auth/login-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center text-[#008753]"><Landmark className="mx-auto mb-3 size-12" aria-hidden="true" /><p className="text-xs font-bold tracking-[0.2em] uppercase">National Electoral Portal</p></div>
        <Card>
          <CardHeader className="border-b border-slate-100 pb-5 text-center">
            <CardTitle className="text-2xl">Welcome back</CardTitle>
            <CardDescription>Sign in to your secure voting account.</CardDescription>
          </CardHeader>
          <CardContent className="pt-6"><LoginForm /></CardContent>
        </Card>
      </div>
    </main>
  );
}
