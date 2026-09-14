import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/portal";
import { getSession } from "@/lib/auth/authorization";
export default async function SecurityPage() {
  if (!(await getSession())) redirect("/login");
  return (
    <AppShell>
      <p className="eyebrow">Account care</p>
      <h1 className="page-title">Security</h1>
      <div className="portal-panel mt-7 space-y-4 leading-7">
        <p>
          Use a unique password and sign out when using a shared device. Never
          give another person your password or ask them to cast a ballot for
          you.
        </p>
        <p>
          Your participation page does not disclose your candidate selection. A
          shared internal receipt still allows database operators to correlate
          participation and ballots; this prototype does not claim cryptographic
          anonymity.
        </p>
        <p>
          If a submission is uncertain, check participation before retrying and
          contact the project administrator if it stays pending.
        </p>
        <Link
          className="inline-block text-emerald-800 underline"
          href="/security"
        >
          Read the security architecture
        </Link>
      </div>
    </AppShell>
  );
}
