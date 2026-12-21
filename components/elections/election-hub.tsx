"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ElectionArtwork } from "./election-artwork";
import { resolveElectionAction } from "@/lib/elections/action";
import { formatElectionTime, officeLabels } from "@/lib/elections/format";

export type HubRace = {
  id: string;
  title: string;
  office: string;
  effectiveStatus: string;
  hasVoted: boolean;
  isDemo?: boolean;
  resultsPublishedAt?: string | null;
  endsAt: string;
  startsAt: string;
  state?: string;
  localGovernmentArea?: string;
  areaCouncil?: string;
  candidateCount: number;
};

export function ElectionHub({ races, demoVoter }: { races: HubRace[]; demoVoter: boolean }) {
  const router = useRouter();
  const [starting, setStarting] = useState<string | null>(null);
  const [error, setError] = useState("");
  const grouped = useMemo(() => ({
    open: races.filter((race) => ["vote", "recorded"].includes(resolveElectionAction(race, demoVoter).kind)),
    replay: races.filter((race) => resolveElectionAction(race, demoVoter).kind === "replay"),
    later: races.filter((race) => ["results", "upcoming", "unavailable"].includes(resolveElectionAction(race, demoVoter).kind)),
  }), [races, demoVoter]);

  async function beginReplay(race: HubRace) {
    if (starting) return;
    setStarting(race.id);
    setError("");
    const key = `electoral-project:replay:${race.id}`;
    const idempotencyKey = crypto.randomUUID();
    try {
      const response = await fetch("/api/practice/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raceId: race.id, idempotencyKey }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "This replay could not be started.");
      sessionStorage.setItem(key, body.sessionId);
      router.push(`/voter/practice/${race.id}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "This replay could not be started.");
      setStarting(null);
    }
  }

  const section = (title: string, items: HubRace[], intro?: string) => items.length > 0 && (
    <section className="election-group" aria-labelledby={`group-${title.replaceAll(" ", "-")}`}>
      <div className="election-group__heading">
        <h2 id={`group-${title.replaceAll(" ", "-")}`}>{title}</h2>
        {intro && <p>{intro}</p>}
      </div>
      <div className="election-grid">
        {items.map((race) => {
          const action = resolveElectionAction(race, demoVoter);
          const jurisdiction = race.localGovernmentArea || race.areaCouncil || race.state || "Federal Republic of Nigeria";
          const dateLabel = race.effectiveStatus === "ongoing"
            ? `Voting closes ${formatElectionTime(race.endsAt)}`
            : race.effectiveStatus === "scheduled"
              ? `Voting opens ${formatElectionTime(race.startsAt)}`
              : `Voting ended ${formatElectionTime(race.endsAt)}`;
          return (
            <article key={race.id} className={`election-card election-card--${action.kind}`}>
              <div className="election-card__art"><ElectionArtwork office={race.office} /></div>
              <div className="election-card__body">
                <div className="election-card__status"><span aria-hidden="true" />{action.kind === "replay" ? "Voting closed" : action.label}</div>
                <p className="election-card__office">{officeLabels[race.office] || race.office}</p>
                <h3>{race.title}</h3>
                <p className="election-card__scope">{jurisdiction} · {race.candidateCount} candidate{race.candidateCount === 1 ? "" : "s"}</p>
                <p className="election-card__date">{dateLabel}</p>
                {action.kind === "replay" ? (
                  <button className="election-card__action" disabled={Boolean(starting)} onClick={() => void beginReplay(race)}>
                    {starting === race.id ? "Opening replay…" : action.label}
                  </button>
                ) : "href" in action ? (
                  <Link className="election-card__action" href={action.href}>{action.label}</Link>
                ) : (
                  <span className="election-card__action election-card__action--disabled">{action.label}</span>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );

  return (
    <>
      {error && <p role="alert" className="hub-alert">{error}</p>}
      {section(grouped.open.length ? "Open for you" : "Election replays", grouped.open.length ? grouped.open : grouped.replay, grouped.open.length ? undefined : "Practice the complete voting process using a completed fictional election.")}
      {grouped.open.length > 0 && section("Completed elections", grouped.replay, "Replay a fictional election without changing its published result.")}
      {section("Other elections", grouped.later)}
      {!races.length && <div className="hub-empty"><h2>No eligible elections</h2><p>No published research election matches your simulation jurisdiction. The historical catalogue may not have been imported yet.</p></div>}
    </>
  );
}
