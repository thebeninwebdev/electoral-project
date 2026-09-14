"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
export function GeographyForm() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <form
      className="portal-panel grid gap-4 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          const values = Object.fromEntries(new FormData(e.currentTarget));
          const response = await fetch("/api/admin/geographies", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...values, isDemo: true }),
          });
          const result = await response.json();
          setMessage(response.ok ? "Geography saved." : result.message);
          if (response.ok) router.refresh();
        } catch {
          setMessage("The request failed. Try again shortly.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {[
        ["key", "Stable key (e.g. edo:oredo)"],
        ["name", "Display name"],
        ["parentKey", "Parent key"],
        ["stateKey", "State key"],
      ].map(([name, label]) => (
        <label key={name} className="grid gap-2 text-sm">
          {label}
          <input
            name={name}
            required={name === "key" || name === "name"}
            className="h-11 rounded border border-slate-300 px-3"
          />
        </label>
      ))}
      <label className="grid gap-2 text-sm">
        Level
        <select
          name="level"
          className="h-11 rounded border border-slate-300 px-3"
        >
          {[
            "national",
            "state",
            "senatorial_district",
            "federal_constituency",
            "state_constituency",
            "local_government_area",
            "area_council",
            "ward",
          ].map((level) => (
            <option key={level}>{level}</option>
          ))}
        </select>
      </label>
      <Button disabled={busy} className="self-end">
        {busy ? "Saving..." : "Save demonstration geography"}
      </Button>
      {message && (
        <p role="status" className="sm:col-span-2 text-sm">
          {message}
        </p>
      )}
    </form>
  );
}
