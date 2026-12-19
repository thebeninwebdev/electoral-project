import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/authorization";
import { ElectoralRegisterManager } from "@/components/admin/electoral-register-manager";
import { listVoters } from "@/lib/voters/repository";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  // Layouts and pages can render concurrently. Authorize before reading the register.
  if (!(await requireAdmin())) redirect("/login");
  const voters = await listVoters();
  return (
    <>
      <p className="eyebrow">Voter administration</p>
      <h1 className="page-title">Electoral register</h1>
      <p className="mb-7 mt-3 text-slate-600">
        Maintain the prototype records used to validate account activation. The
        latest 250 records are shown.
      </p>
      <ElectoralRegisterManager voters={voters} />
    </>
  );
}
