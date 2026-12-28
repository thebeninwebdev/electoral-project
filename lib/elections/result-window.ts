export const RESULT_INTERVAL_MS = 15 * 60 * 1000;

// All visitors use the same completed quarter hour, regardless of page load time.
export function resultCutoff(now = Date.now()) {
  return new Date(now - (now % RESULT_INTERVAL_MS));
}

export function nextResultDelay(cutoff: Date, now = Date.now()) {
  return Math.max(0, cutoff.getTime() + RESULT_INTERVAL_MS - now);
}
