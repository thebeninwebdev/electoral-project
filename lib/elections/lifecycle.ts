type Window = {
  status: string;
  startsAt: Date | string;
  endsAt: Date | string;
};
type EventWindow = {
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
export function raceStatus(race: Window, event: EventWindow, now = new Date()) {
  const parent = effectiveStatus(
    event.status,
    event.startTime,
    event.endTime,
    now,
  );
  if (!event.isPublished || parent === "draft") return "draft";
  if (parent === "cancelled") return "cancelled";
  if (["draft", "cancelled"].includes(race.status)) return race.status;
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
    effectiveStatus(event.status, event.startTime, event.endTime, now) ===
      "completed" &&
    raceStatus(race, event, now) === "completed"
  );
}

export function resultState(
 race: Window & { resultsPublishedAt?: Date | string | null },
 event: EventWindow,
 now = new Date(),
): "live" | "provisional" | "published" | "unavailable" {
 const status = raceStatus(race, event, now);
 if (status === "ongoing") return "live";
 if (status !== "completed") return "unavailable";
 return race.resultsPublishedAt && canPublishResults(race, event, now)
   ? "published" : "provisional";
}
