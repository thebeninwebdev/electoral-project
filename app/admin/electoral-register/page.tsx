import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Database, Landmark } from "@/components/ui/icons";

import { ElectoralRegisterManager } from "@/components/admin/electoral-register-manager";
import { requireAdmin } from "@/lib/auth/authorization";
import { listVoters } from "@/lib/voters/repository";

export const metadata: Metadata = { title: "Manage Electoral Register" };

export default async function ElectoralRegisterPage() {
  if (!(await requireAdmin())) redirect("/login");

  const voters = await listVoters();

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl items-center px-4 py-4 sm:px-6"><Link href="/" className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-full bg-emerald-50 text-[#008753]"><Landmark className="size-5" /></span><span><span className="block text-sm font-bold text-slate-900">National Electoral Portal</span><span className="block text-xs text-slate-500">Electoral Register</span></span></Link></div></header>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10"><div className="mb-8 flex items-start gap-3"><span className="mt-1 flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#008753] text-white"><Database className="size-5" /></span><div><h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Electoral Register</h1><p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">Add and maintain the official voter records used to verify account activation requests.</p></div></div><ElectoralRegisterManager voters={voters} /></div>
    </main>
  );
}
