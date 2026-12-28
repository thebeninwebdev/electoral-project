"use client";
import { useState } from "react";
import Link from "next/link";

import { isDemoCatalogueEvent, isLegacyDemoEvent } from "@/lib/elections/catalogue";
import { AnimatedCount } from "./animated-count";
import { useLiveResults, type ResultEvent } from "./use-live-results";
export function LiveResults({
  initialEvents,
  initialCutoff,
  activeOnly = false,
  eventId,
  demoOnly = false,
  catalogueOnly = false,
}: {
  initialEvents: ResultEvent[] | null;
  initialCutoff: string;
  activeOnly?: boolean;
  eventId?: string;
  demoOnly?: boolean;
  catalogueOnly?: boolean;
}) {
  const { events, updated, failed } = useLiveResults(initialEvents, initialCutoff);
  const [filter, setFilter] = useState(activeOnly ? "" : initialEvents?.[0]?.id ?? "");
  const available = (events ?? []).filter(
    (e) =>
      (!eventId || e.id === eventId) &&
      (!demoOnly || e.isDemo) &&
      (!catalogueOnly || isDemoCatalogueEvent(e)) &&
      (!activeOnly || e.effectiveStatus === "ongoing"),
  );
  if (activeOnly && !available.length) return null;
  const selected = available.some((e) => e.id === filter) ? filter : "";
  const shown = available.filter((e) => !selected || e.id === selected);
  const showLive = available.some((event) => event.effectiveStatus === "ongoing");
  return (
    <div className={activeOnly ? "mb-12" : undefined}>
      {activeOnly && <h2 className="mb-3 text-2xl font-semibold sm:text-3xl">Ongoing elections</h2>}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p
          role="status"
          className={
            failed ? "text-sm text-amber-800" : "text-sm text-slate-600"
          }
        >
          {failed
            ? "Updates temporarily unavailable. Retrying automatically."
            : showLive
              ? "Provisional results update every 15 minutes to help protect voter privacy."
              : available.some((event) => event.effectiveStatus === "scheduled")
                ? "Provisional results will update every 15 minutes once voting opens."
                : "Voting closed · Practice ballots never change these figures."}
          {showLive && updated && (
            <span className="block mt-1">
              Results as of{" "}
              {new Date(updated).toLocaleTimeString("en-NG", {
                timeZone: "Africa/Lagos",
              })}{" "}
              WAT
            </span>
          )}
        </p>
        {!eventId && (
          <label className="text-sm font-medium">
            Election
            <select
              className="ml-3 max-w-full rounded border border-slate-300 bg-white p-2"
              value={selected}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="">
                All {activeOnly ? "active " : ""}elections
              </option>
              {available.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {!shown.length && (
        <p className="portal-panel">
          {events
            ? "No matching elections are available."
            : "Waiting for election counts. Please check back shortly."}
        </p>
      )}
      <div className="space-y-10">
        {shown.map((event) => (
          <section key={event.id}>
            {!eventId && (
              <h2 className="mb-4 text-2xl font-semibold">
                <Link href={"/elections/" + event.id}>{event.title}</Link>
              </h2>
            )}
            {event.isDemo && (
              <p className="mb-4 text-sm text-amber-800">
                {isLegacyDemoEvent(event) ? "Original demo election · recorded test counts" : "Demonstration election"}
              </p>
            )}
            <div className="grid gap-5 lg:grid-cols-2">
              {event.races.map((race) => (
                <article key={race.id} className="portal-panel min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <h3 className="text-lg font-semibold">{race.title}</h3>
                    <span className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold">
                      {race.resultSource === "fictional_fixture"
                        ? "Fixed fictional result"
                        : race.resultState === "live"
                          ? "Provisional"
                        : race.resultState === "published"
                          ? "Published final result"
                          : race.resultState === "provisional"
                            ? "Closed - provisional"
                            : race.effectiveStatus === "completed" ? "Sample results unavailable" : "Voting has not opened"}
                    </span>
                  </div>
                  {race.turnout === null ? (
                    <p className="mt-5 text-sm text-slate-600">
                      {race.effectiveStatus === "completed" ? "No original result is available for this race." : "Counts will appear when voting opens."}
                    </p>
                  ) : (
                    <>
                      <p className="my-5 font-semibold tabular-nums">
                        <AnimatedCount value={race.turnout} /> {race.resultSource === "fictional_fixture" ? "fictional sample votes" : race.turnout === 1 ? "ballot counted" : "ballots counted"}
                      </p>
                      <div className="space-y-5">
                        {race.candidates.map((candidate) => {
                          const percent = race.turnout
                            ? (candidate.votes / race.turnout) * 100
                            : 0;
                          return (
                            <div key={candidate.id}>
                              <div className="mb-2 flex justify-between gap-4 text-sm">
                                <p className="font-medium">
                                  {candidate.fullName}
                                </p>
                                <p className="shrink-0 text-right tabular-nums">
                                  <AnimatedCount value={candidate.votes} />{" "}
                                  {race.resultSource === "fictional_fixture" ? "sample votes" : candidate.votes === 1 ? "vote" : "votes"}
                                  <br />
                                  {percent.toFixed(1)}%
                                </p>
                              </div>
                              <div
                                aria-hidden="true"
                                className="h-2 bg-slate-100"
                              >
                                <div
                                  className="h-full bg-emerald-700 transition-[width] duration-700 ease-out motion-reduce:transition-none"
                                  style={{ width: percent + "%" }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                  {race.effectiveStatus === "ongoing" && (
                    <Link
                      href={"/voter/elections/" + race.id}
                      className="mt-6 inline-block text-sm font-semibold text-emerald-800"
                    >
                      Check eligibility & vote
                    </Link>
                  )}
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
