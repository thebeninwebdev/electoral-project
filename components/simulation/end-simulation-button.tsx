"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { clearDemoVoterCard } from "@/lib/demo/voter-card-session";
import { clearIssuedVoterCardLocalData } from "@/lib/demo/voter-card-local-db";

export function EndSimulationButton() {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  async function end() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/simulation/session", { method: "DELETE" });
      if (!response.ok) throw new Error();
      const stored = (() => { try { return sessionStorage.getItem("electoral-project:generated-voter-card:v2"); } catch { return null; } })();
      const voterId = stored ? (JSON.parse(stored) as { voterId?: string }).voterId : undefined;
      clearDemoVoterCard(voterId);
      if (voterId) await clearIssuedVoterCardLocalData(voterId).catch(() => undefined);
      new BroadcastChannel("electoral-simulation").postMessage({ type: "ended" });
      router.replace("/"); router.refresh();
    } catch { setError("The server could not confirm termination. Your simulation remains active; try again."); setBusy(false); }
  }
  if (!confirming) return <button className="text-sm text-slate-200 underline" onClick={() => setConfirming(true)}>End simulation</button>;
  return <div className="space-y-2 text-sm"><p>End your simulation and remove local personalisation?</p><div className="flex gap-2"><button disabled={busy} className="rounded bg-red-700 px-3 py-2" onClick={() => void end()}>{busy ? "Ending…" : "End simulation"}</button><button className="rounded border px-3 py-2" onClick={() => setConfirming(false)}>Cancel</button></div>{error && <p role="alert" className="text-red-200">{error}</p>}</div>;
}
