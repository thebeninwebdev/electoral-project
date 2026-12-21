export type VoteRetryResult = "recorded" | "expired" | "unconfirmed";

/**
 * Attempt to reopen the same ballot. A recorded participation must block
 * access before a new candidate is chosen. This read-only check never
 * creates a replay session or submits another ballot.
 */
export async function checkVoteRetry(
  statusEndpoint: string,
  practiceMode: boolean,
  readStatus: (url: string, options: RequestInit) => Promise<Response> = fetch,
): Promise<VoteRetryResult> {
  try {
    const response = await readStatus(statusEndpoint, { method: "GET", cache: "no-store" });
    if (response.status === 401 || response.status === 404) return "expired";
    if (!response.ok) return "unconfirmed";
    const body = await response.json();
    const recorded = practiceMode
      ? typeof body?.total === "number" && body.total > 0
      : body?.recorded === true;
    return recorded ? "recorded" : "unconfirmed";
  } catch {
    return "unconfirmed";
  }
}
