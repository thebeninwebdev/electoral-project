import Link from "next/link";
import { redirect } from "next/navigation";
import { BadgeCheck, Landmark } from "@/components/ui/icons";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getSession } from "@/lib/auth/authorization";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  
  const role = "role" in session.user ? session.user.role : "user";

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4"><div className="flex items-center gap-3 text-[#008753]"><Landmark className="size-7" /><span className="font-bold">Electoral Portal</span></div><SignOutButton /></div></header>
      <div className="mx-auto max-w-5xl px-4 py-12">
        <Card className="max-w-2xl">
          <CardHeader><div className="flex items-center gap-3"><BadgeCheck className="size-8 text-[#008753]" /><CardTitle className="text-2xl">Account verified</CardTitle></div></CardHeader>
          <CardContent className="space-y-4 text-sm text-slate-600"><p>Welcome, <span className="font-semibold text-slate-900">{session.user.name}</span>. Your account is authenticated and linked to the electoral register.</p>{role === "admin" ? <span className="flex flex-wrap gap-4"><Link href="/admin/elections" className="font-semibold text-[#007649] hover:underline">Manage elections &rarr;</Link><Link href="/admin/electoral-register" className="font-semibold text-[#007649] hover:underline">Manage voter register &rarr;</Link></span> : <Link href="/voter/elections" className="inline-flex font-semibold text-[#007649] hover:underline">View active elections &rarr;</Link>}</CardContent>
        </Card>
      </div>
    </main>
  );
}
