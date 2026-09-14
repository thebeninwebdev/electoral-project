import { connectMongoose } from "@/lib/db/mongoose";
import { RaceParticipation, AnonymousBallot } from "@/models/race-vote";
export const dynamic = "force-dynamic";
export default async function SystemPage() {
  const connection = await connectMongoose();
  const hello = await connection.connection.db!.admin().command({ hello: 1 });
  const [reservations, ballots] = await Promise.all([
    RaceParticipation().countDocuments(),
    AnonymousBallot().countDocuments(),
  ]);
  return (
    <>
      <p className="eyebrow">Operational configuration</p>
      <h1 className="page-title">System</h1>
      <dl className="portal-panel mt-7 grid gap-6 sm:grid-cols-2">
        {[
          ["Database", "Connected"],
          [
            "Vote storage",
            hello.setName || hello.msg === "isdbgrid"
              ? "MongoDB transactions"
              : "Standalone reservation mode",
          ],
          ["Display timezone", "Africa/Lagos (WAT)"],
          ["Participation / ballot counts", reservations + " / " + ballots],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="eyebrow">{label}</dt>
            <dd className="mt-2">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="portal-panel mt-6">
        <h2 className="font-semibold">Reconciliation</h2>
        <p className="mt-3 text-sm leading-7">
          A standalone interrupted submission may leave a participation
          reservation. Never remove it while a request may still be running.
          Stop voting writes, back up the database, and reconcile receipts using
          the documented maintenance procedure. Publication rejects a race with
          unmatched records.
        </p>
      </div>
    </>
  );
}
