/**
 * Read-only fictional data for the public academic walkthrough.
 * No database writes, ballots, cron jobs, or real election identifiers.
 */
export const SAMPLE_CANDIDATES = [
  {
    id: "a",
    name: "Candidate A",
    party: "Learning Alliance",
    platform: "Expand rural libraries and teacher training.",
    votes: 142,
  },
  {
    id: "b",
    name: "Candidate B",
    party: "Transit Union",
    platform: "Connect farming communities to regional markets.",
    votes: 118,
  },
  {
    id: "c",
    name: "Candidate C",
    party: "Water Coalition",
    platform: "Fund community wells and water testing.",
    votes: 97,
  },
] as const;

export const SAMPLE_TOTAL = SAMPLE_CANDIDATES.reduce(
  (total, candidate) => total + candidate.votes,
  0,
);

export type DemoElectionStatus = "ongoing" | "scheduled" | "completed";
export type DemoElection = {
  id: string;
  title: string;
  description: string;
  effectiveStatus: DemoElectionStatus;
  startTime: string;
  endTime: string;
};

const DAY = 24 * 60 * 60 * 1000;

/**
 * Rolling example scenarios keep the three election stages visible years after
 * the original defence. Their dates are relative to the visit and are not
 * scheduled elections or entries in the electoral database.
 */
export function getRollingDemoElections(now: Date = new Date()): DemoElection[] {
  const base = now.getTime();
  const dayFromNow = (days: number) =>
    new Date(base + days * DAY).toISOString();

  return [
    {
      id: "practice-open",
      title: "Presidential voting exercise",
      description: "An open, fictional election scenario. Try casting a practice ballot and attempting to vote twice.",
      effectiveStatus: "ongoing",
      startTime: dayFromNow(-1),
      endTime: dayFromNow(2),
    },
    {
      id: "practice-upcoming",
      title: "Upcoming election example",
      description: "Shows how an election notice can be presented before its simulated voting window opens.",
      effectiveStatus: "scheduled",
      startTime: dayFromNow(3),
      endTime: dayFromNow(5),
    },
    {
      id: "practice-completed",
      title: "Completed election example",
      description: "Explore a fixed set of fabricated results after a fictional election has closed.",
      effectiveStatus: "completed",
      startTime: dayFromNow(-7),
      endTime: dayFromNow(-5),
    },
  ];
}
