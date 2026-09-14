import { redirect } from "next/navigation";
import { AppShell, EmptyState } from "@/components/portal";
import { getParticipationHistory } from "@/lib/elections/service";
import { formatElectionTime } from "@/lib/elections/format";
export const dynamic = "force-dynamic";
export default async function ParticipationPage() {
  const items = await getParticipationHistory();
  if (!items) redirect("/login");
  return (
    <AppShell>
      <p className="eyebrow">Private account record</p>
      <h1 className="page-title">My participation</h1>
      <p className="mb-8 mt-4 text-slate-600">
        Submission status only. Candidate choices and internal ballot receipts
        are never shown here.
      </p>
      {items.length ? (
        <div className="space-y-4">
          {items.map((item) => (
            <article
              key={item.id}
              className="portal-panel flex flex-wrap justify-between gap-4"
            >
              <div>
                <h2 className="font-semibold">{item.title}</h2>
                <p className="mt-2 text-sm text-slate-600">
                  {formatElectionTime(item.votedAt)}
                </p>
              </div>
              <p className="text-sm font-semibold">
                {item.confirmed
                  ? "Ballot received"
                  : "Pending reconciliation - contact administrator"}
              </p>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title="No participation yet">
          After you submit a ballot, its status will appear here.
        </EmptyState>
      )}
    </AppShell>
  );
}
