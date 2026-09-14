import { redirect } from "next/navigation";
import { AppShell } from "@/components/portal";
import { getAuthenticatedVoter } from "@/lib/elections/service";
export default async function ProfilePage() {
  const data = await getAuthenticatedVoter();
  if (!data) redirect("/login");
  const v = data.voter;
  return (
    <AppShell>
      <p className="eyebrow">Electoral register</p>
      <h1 className="page-title">My electoral details</h1>
      <p className="my-5 text-slate-600">
        Location changes require administrator review. These details determine
        your eligible races.
      </p>
      <dl className="portal-panel grid gap-6 sm:grid-cols-2">
        {[
          ["Name", v.firstName + " " + v.surname],
          ["Record status", v.status],
          ["State", v.state],
          ["LGA / area council", v.areaCouncil || v.lga],
          ["Ward", v.ward],
          ["Polling unit", v.pollingUnit],
          ["Senatorial district", v.senatorialDistrict],
          ["Federal constituency", v.federalConstituency],
          ["State constituency", v.stateConstituency],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="eyebrow">{label}</dt>
            <dd className="mt-2">{value || "Not recorded"}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-sm text-slate-600">
        Demonstration geography is incomplete and is not an authoritative
        boundary dataset.
      </p>
    </AppShell>
  );
}
