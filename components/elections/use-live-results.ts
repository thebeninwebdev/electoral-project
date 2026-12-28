"use client";
import { useEffect, useState } from "react";
import { RESULT_INTERVAL_MS } from "@/lib/elections/result-window";

export type ResultEvent = {
  id: string;
  slug?: string;
  title: string;
  effectiveStatus: string;
  isDemo?: boolean;
  races: {
    id: string;
    title: string;
    effectiveStatus: string;
    resultState: string;
    turnout: number | null;
    resultSource?: "fictional_fixture" | "recorded_ballots";
    candidates: { id: string; fullName: string; votes: number }[];
  }[];
};

export function useLiveResults(initialEvents: ResultEvent[] | null, initialCutoff: string) {
  const [events, setEvents] = useState(initialEvents);
  const [updated, setUpdated] = useState(initialCutoff);
  const [failed, setFailed] = useState(!initialEvents);
  useEffect(() => {
    let disposed = false;
    let controller: AbortController | undefined;
    let timer: ReturnType<typeof setTimeout>;
    let due = initialEvents ? Date.parse(initialCutoff) + RESULT_INTERVAL_MS : 0;

    function schedule() {
      clearTimeout(timer);
      if (disposed || document.hidden || controller) return;
      // A hidden tab only needs to catch up if it missed a publication.
      const delay = Math.min(RESULT_INTERVAL_MS, due - Date.now());
      timer = setTimeout(refresh, Math.max(0, delay));
    }

    async function refresh() {
      if (disposed || document.hidden || controller) return;
      const request = new AbortController();
      controller = request;
      const timeout = setTimeout(() => request.abort(), 15000);
      try {
        const response = await fetch("/api/elections/results", {
          cache: "no-store",
          signal: request.signal,
        });
        if (!response.ok) throw new Error("Unavailable");
        const data = await response.json();
        if (disposed) return;
        setEvents(data.events);
        setUpdated(data.updatedAt);
        setFailed(false);
        // Follow the server clock even if the visitor's clock is inaccurate.
        due = Date.now() + data.nextUpdateInMs;
      } catch {
        if (!disposed) setFailed(true);
        due = Date.now() + 60_000;
      } finally {
        clearTimeout(timeout);
        controller = undefined;
        schedule();
      }
    }

    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      disposed = true;
      clearTimeout(timer);
      controller?.abort();
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [initialCutoff, initialEvents]);
  return { events, updated, failed };
}
