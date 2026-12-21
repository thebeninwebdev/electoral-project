"use client";
import { useEffect, useState } from "react";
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

export function useLiveResults(initialEvents: ResultEvent[] | null) {
  const [events, setEvents] = useState(initialEvents);
  const [updated, setUpdated] = useState<string | null>(null);
  const [failed, setFailed] = useState(!initialEvents);
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    let disposed = false,
      socket: WebSocket | null = null,
      controller: AbortController | null = null;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let watchdog: ReturnType<typeof setTimeout> | undefined;
    let retryDelay = 1000,
      pending = false;
    async function refresh() {
      if (disposed || document.hidden) return;
      if (controller) {
        pending = true;
        return;
      }
      controller = new AbortController();
      const timeout = setTimeout(() => controller?.abort(), 15000);
      try {
        const response = await fetch("/api/elections/results", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Unavailable");
        const data = await response.json();
        if (!disposed) {
          setEvents(data.events);
          setUpdated(data.updatedAt);
          setFailed(false);
        }
      } catch {
        if (!disposed) setFailed(true);
      } finally {
        clearTimeout(timeout);
        controller = null;
        if (pending && !disposed) {
          pending = false;
          void refresh();
        }
      }
    }
    function connect() {
      if (disposed || document.hidden) return;
      const url = new URL("/ws/results", window.location.href);
      url.protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      socket = new WebSocket(url);
      watchdog = setTimeout(() => socket?.close(), 10000);
      socket.onopen = () => {
        clearTimeout(watchdog);
        retryDelay = 1000;
        void refresh();
      };
      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          if (message.type === "status") {
            setConnected(message.available === true);
            void refresh();
          }
          if (message.type === "results-changed") void refresh();
        } catch {
          /* Ignore invalid messages; the next snapshot remains authoritative. */
        }
      };
      socket.onerror = () => socket?.close();
      socket.onclose = () => {
        clearTimeout(watchdog);
        if (disposed) return;
        setConnected(false);
        retry = setTimeout(connect, retryDelay + Math.random() * 500);
        retryDelay = Math.min(retryDelay * 2, 30000);
      };
    }
    function visibility() {
      if (document.hidden) {
        clearTimeout(retry);
        socket?.close();
      } else {
        clearTimeout(retry);
        if (!socket || socket.readyState === WebSocket.CLOSED) connect();
        void refresh();
      }
    }
    connect();
    void refresh();
    // Recovery snapshots also cover clock-based opening/closing and missed messages.
    const interval = setInterval(() => void refresh(), 30000);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      disposed = true;
      clearInterval(interval);
      clearTimeout(retry);
      clearTimeout(watchdog);
      socket?.close();
      controller?.abort();
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  return { events, updated, failed, connected };
}
