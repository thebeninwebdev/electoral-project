/**
 * Reserved identifiers for the two versioned demonstration datasets.
 * Legacy demo rows remain public and replayable, but are retired from live voting.
 * The research scenario is a fixed, fictional historical snapshot, not a rolling poll.
 */
export const RETIRED_EVENT_SLUGS = [
  "demo-federal-general-election",
  "demo-edo-state-election",
  "demo-lagos-state-election",
  "demo-edo-oredo-local-election",
  "demo-lagos-ikeja-local-election",
  "demo-fct-amac-election",
] as const;

export const RESEARCH_NAMESPACE = "research-nationwide-v1";
export const RESEARCH_START = "2026-09-15T08:00:00+01:00";
export const RESEARCH_END = "2026-09-15T17:00:00+01:00";
export const RESEARCH_PUBLISHED = "2026-09-15T19:00:00+01:00";
export const RESEARCH_EVENT_COUNT = 66;
export const RESEARCH_RACE_COUNT = 529;
export const RESEARCH_CANDIDATE_COUNT = 3;

type CatalogueEvent = { slug?: string; isDemo?: boolean };

export function isRetiredEvent(event: CatalogueEvent) {
  return RETIRED_EVENT_SLUGS.some((slug) => slug === event.slug);
}

export function isLegacyDemoEvent(event: CatalogueEvent) {
  return event.isDemo === true && isRetiredEvent(event);
}

export function isResearchEvent(event: CatalogueEvent) {
  return event.slug?.startsWith(RESEARCH_NAMESPACE + "-") === true;
}

export function isLockedCatalogueEvent(event: CatalogueEvent) {
  return isRetiredEvent(event) || isResearchEvent(event);
}

export function isDemoCatalogueEvent(event: CatalogueEvent) {
  return isLegacyDemoEvent(event) || isResearchEvent(event);
}

// Centralized query used by every public event list and exact-ID lookup.
export function publicElectionFilter() {
  return {
    $or: [
      { isPublished: true, status: { $nin: ["draft", "cancelled"] }, slug: { $nin: [...RETIRED_EVENT_SLUGS] } },
      // Recover the known demo catalogue even if an earlier migration unpublished it.
      { slug: { $in: [...RETIRED_EVENT_SLUGS] }, isDemo: true },
    ],
  };
}

// Date projection repairs the public view even before the optional metadata
// migration has run. No writes or synthesized votes happen on a page request.
export function catalogueEventView<T extends CatalogueEvent>(event: T) {
  if (isLegacyDemoEvent(event)) return { ...event, status: "completed" as const, isPublished: true };
  return isResearchEvent(event)
    ? { ...event, status: "completed" as const, electionDate: new Date(RESEARCH_START),
        startTime: new Date(RESEARCH_START), endTime: new Date(RESEARCH_END) }
    : event;
}

export function catalogueRaceView<T extends { status: string; startsAt: Date; endsAt: Date }>(race: T, event: CatalogueEvent) {
  if (isLegacyDemoEvent(event) && !["draft", "cancelled"].includes(race.status))
    return { ...race, status: "completed" as const };
  return isResearchEvent(event)
    ? { ...race, status: "completed" as const, startsAt: new Date(RESEARCH_START), endsAt: new Date(RESEARCH_END) }
    : race;
}

// A research race must have one valid authored tally for each of its three
// original candidates. Missing/partial data must never fall back to live ballots.
export function hasCompleteResearchTallies(
  candidates: ReadonlyArray<{ _id: unknown }>,
  tallies: ReadonlyArray<{ candidateId: unknown; votes: number }>,
) {
  if (candidates.length !== RESEARCH_CANDIDATE_COUNT || tallies.length !== candidates.length) return false;
  const ids = new Set(candidates.map((candidate) => String(candidate._id)));
  return ids.size === candidates.length && tallies.every((tally) =>
    Number.isSafeInteger(tally.votes) && tally.votes >= 0 && ids.delete(String(tally.candidateId))
  );
}
