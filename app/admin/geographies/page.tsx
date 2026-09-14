import { connectMongoose } from "@/lib/db/mongoose";
import { ElectionGeography } from "@/models/election-domain";
import { GeographyForm } from "@/components/admin/geography-form";
export const dynamic = "force-dynamic";
export default async function GeographiesPage() {
  await connectMongoose();
  const rows = await ElectionGeography().find().sort({ key: 1 }).lean();
  return (
    <>
      <p className="eyebrow">Electoral geography</p>
      <h1 className="page-title">Geographies</h1>
      <p className="mb-7 mt-3 max-w-3xl leading-7 text-slate-600">
        A demonstration catalogue, not authoritative Nigerian boundaries. Race
        eligibility uses normalized register and race scope fields; catalogue
        edits do not silently remap existing records.
      </p>
      <GeographyForm />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((row) => (
          <article key={String(row._id)} className="portal-panel">
            <h2 className="font-semibold">{row.name}</h2>
            <p className="mt-2 text-sm text-slate-600">
              {row.level.replaceAll("_", " ")}
            </p>
            <p className="mt-2 break-all text-xs">{row.key}</p>
            <p className="mt-2 text-xs">
              Parent: {row.parentKey ?? "None"} -{" "}
              {row.isDemo ? "Demonstration" : "Imported record"}
            </p>
          </article>
        ))}
      </div>
    </>
  );
}
