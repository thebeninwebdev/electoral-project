"use client";

import { useState } from "react";
import Link from "next/link";
import geography from "@/data/nigeria-states-lgas.json";

type Card = { voterId: string; fullName: string; state: string; council: string; claimToken: string };
const states = Object.entries(geography).map(([key, councils]) => ({
  state: key === "Federal Capital Territory" ? "FCT" : key,
  councils: councils.map((value) => key === "Federal Capital Territory" && value === "Municipal" ? "Abuja Municipal" : value),
})).sort((a, b) => a.state.localeCompare(b.state));
const KEY = "electoral-project:generated-voter-card:v1";

export function VoterCardForm() {
  const [state, setState] = useState("");
  const [council, setCouncil] = useState("");
  const [card, setCard] = useState<Card | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const councils = states.find((item) => item.state === state)?.councils ?? [];
  async function issueCard(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/demo/voter-card", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state, council }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Card generation failed.");
      setCard(data.card as Card);
      try { window.sessionStorage.setItem(KEY, JSON.stringify(data.card)); } catch {
        // The card remains visible for manual copying when browser storage is disabled.
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Card generation failed.");
    } finally {
      setBusy(false);
    }
  }
  if (card) return (
    <section className="portal-panel max-w-2xl" aria-live="polite">
      <p className="eyebrow">Fictional · Academic demonstration only</p>
      <h2 className="mt-3 text-2xl font-semibold">Your demo voter card</h2>
      <p className="mt-3 text-sm text-slate-600">This is not a Nigerian Permanent Voter Card, does not establish legal identity, and cannot be used in any real election.</p>
      <dl className="mt-6 divide-y border-y text-sm">
        {([["Name", card.fullName], ["Demo voter ID", card.voterId], ["State", card.state], ["Local council", card.council], ["Card activation code", card.claimToken]] as const).map(([name, value]) => (
          <div className="grid gap-1 py-3 sm:grid-cols-[170px_1fr]" key={name}>
            <dt className="text-slate-600">{name}</dt><dd className="break-all font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm text-amber-900">Save your ID and activation code before leaving this page. The code is only shown when the card is created and is required for account activation.</p>
      <Link href="/register" className="portal-button mt-6 inline-flex">Activate my voter account</Link>
    </section>
  );
  return (
    <form className="portal-panel max-w-2xl space-y-5" onSubmit={issueCard}>
      <h2 className="text-xl font-semibold">Create a fictional voter profile</h2>
      <p className="text-sm text-slate-600">Choose a Nigerian location. The system assigns an invented name, voter ID and separate card-activation secret. Do not enter a real voter identification number.</p>
      <div>
        <label htmlFor="state" className="mb-2 block text-sm font-semibold">State / FCT</label>
        <select id="state" required value={state} onChange={(e) => { setState(e.target.value); setCouncil(""); }} className="w-full rounded border border-slate-300 bg-white p-3">
          <option value="">Choose a state</option>
          {states.map((entry) => <option value={entry.state} key={entry.state}>{entry.state}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="council" className="mb-2 block text-sm font-semibold">Local government / area council</label>
        <select id="council" required value={council} disabled={!state} onChange={(e) => setCouncil(e.target.value)} className="w-full rounded border border-slate-300 bg-white p-3">
          <option value="">Choose a local council</option>
          {councils.map((name) => <option value={name} key={name}>{name}</option>)}
        </select>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="submit" className="portal-button" disabled={busy || !state || !council}>{busy ? "Generating..." : "Generate fictional voter card"}</button>
      <p className="text-xs text-slate-500">The generated profile is saved to the demo electoral register. You must activate it before signing in.</p>
    </form>
  );
}
