"use client";

import { useState } from "react";
import { checkVoteRetry, type VoteRetryResult } from "@/lib/elections/vote-retry";

export function DuplicateVoteAction({
  statusEndpoint,
  practiceMode,
  initiallyBlocked = false,
  disabled = false,
}: {
  statusEndpoint: string;
  practiceMode: boolean;
  initiallyBlocked?: boolean;
  disabled?: boolean;
}) {
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<VoteRetryResult | null>(initiallyBlocked ? "recorded" : null);

  async function tryAgain() {
    if (checking || disabled) return;
    setChecking(true);
    setResult(null);
    const outcome = await checkVoteRetry(statusEndpoint, practiceMode);
    setResult(outcome);
    setChecking(false);
  }

  return (
    <div className="duplicate-vote-action">
      <button type="button" className="secondary-action" onClick={() => void tryAgain()} disabled={checking || disabled} aria-busy={checking}>
        {checking ? "Checking voting status…" : "Try voting again"}
      </button>
      {result && (
        <div className="duplicate-vote-feedback" role="alert">
          {result === "recorded" ? (
            <>
              <strong>You have already voted.</strong>
              <p>You cannot vote multiple times in the same {practiceMode ? "simulation" : "election"}. Your original ballot is still recorded.</p>
              {practiceMode && <p>To practise again, choose “Start a new simulation”.</p>}
            </>
          ) : result === "expired" ? (
            <>
              <strong>Your voting session is no longer available.</strong>
              <p>Return to your elections to continue. No additional ballot was cast.</p>
            </>
          ) : (
            <>
              <strong>We couldn’t verify your recorded vote.</strong>
              <p>No new ballot was opened. Please try checking again.</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
