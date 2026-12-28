import { isLegacyDemoEvent, isRetiredEvent, isResearchEvent } from "./catalogue";

type Window = {
  status: string;
  startsAt: Date | string;
  endsAt: Date | string;
};
type EventWindow = {
  slug?: string;
  isDemo?: boolean;
  status: string;
  startTime: Date | string;
  endTime: Date | string;
  isPublished: boolean;
};
export function effectiveStatus(
  status: string,
  startsAt: Date | string,
  endsAt: Date | string,
  now = new Date(),
) {
  if (["draft", "cancelled", "completed"].includes(status)) return status;
  if (
    !["scheduled", "ongoing"].includes(status) ||
    !Number.isFinite(new Date(startsAt).getTime()) ||
    !Number.isFinite(new Date(endsAt).getTime()) ||
    new Date(endsAt) <= new Date(startsAt)
  )
    return "draft";
  if (now < new Date(startsAt)) return "scheduled";
  if (now >= new Date(endsAt)) return "completed";
  return "ongoing";
}
export function eventStatus(event: EventWindow, now = new Date()) {
  if (isRetiredEvent(event)) return isLegacyDemoEvent(event) ? "completed" : "cancelled";
  if (isResearchEvent(event)) return "completed";
  return effectiveStatus(event.status, event.startTime, event.endTime, now);
}
export function raceStatus(race: Window, event: EventWindow, now = new Date()) {
  if (isRetiredEvent(event)) {
    if (!isLegacyDemoEvent(event)) return "cancelled";
    return ["draft", "cancelled"].includes(race.status) ? race.status : "completed";
  }
  const parent = eventStatus(event, now);
  if (!event.isPublished || parent === "draft") return "draft";
  if (parent === "cancelled") return "cancelled";
  if (["draft", "cancelled", "completed"].includes(race.status)) return race.status;
  if (parent === "scheduled" || parent === "completed") return parent;
  return effectiveStatus(race.status, race.startsAt, race.endsAt, now);
}
export function canPublishResults(
  race: Window,
  event: EventWindow,
  now = new Date(),
) {
  return (
    event.isPublished &&
    eventStatus(event, now) === "completed" &&
    raceStatus(race, event, now) === "completed"
  );
}

export function resultState(
 race: Window & { resultsPublishedAt?: Date | string | null },
 event: EventWindow,
 now = new Date(),
 publicationCutoff = now,
): "live" | "provisional" | "published" | "unavailable" {
 const status = raceStatus(race, event, now);
 if (status === "ongoing") return "live";
 if (status !== "completed") return "unavailable";
 // Do not label an older snapshot final if publication occurred during this interval.
 return race.resultsPublishedAt && new Date(race.resultsPublishedAt) <= publicationCutoff && canPublishResults(race, event, now)
   ? "published" : "provisional";
}
