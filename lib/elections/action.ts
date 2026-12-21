export type ElectionAction =
  | { kind: "vote"; label: "Vote now"; href: string }
  | { kind: "recorded"; label: "Vote recorded"; href: string }
  | { kind: "replay"; label: "Simulate voting"; href: string }
  | { kind: "results"; label: "View results"; href: string }
  | { kind: "upcoming"; label: "Upcoming" }
  | { kind: "unavailable"; label: "Voting unavailable" };

export type ActionableRace = { id: string; effectiveStatus: string; hasVoted: boolean; isDemo?: boolean; resultsPublishedAt?: Date | string | null };

export function resolveElectionAction(race: ActionableRace, demoVoter: boolean): ElectionAction {
  if (race.effectiveStatus === "ongoing") return race.hasVoted
    ? { kind: "recorded", label: "Vote recorded", href: "/voter/participation" }
    : { kind: "vote", label: "Vote now", href: `/voter/elections/${race.id}` };
  if (race.effectiveStatus === "completed") {
    if (demoVoter && race.isDemo) return { kind: "replay", label: "Simulate voting", href: `/voter/practice/${race.id}` };
    if (race.resultsPublishedAt) return { kind: "results", label: "View results", href: "/results" };
  }
  if (race.effectiveStatus === "scheduled") return { kind: "upcoming", label: "Upcoming" };
  return { kind: "unavailable", label: "Voting unavailable" };
}
