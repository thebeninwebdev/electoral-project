import assert from "node:assert/strict";
import { test } from "node:test";
import { nextResultDelay, resultCutoff, RESULT_INTERVAL_MS } from "../lib/elections/result-window.ts";

test("visitors share the same 15-minute publication window", () => {
  assert.equal(RESULT_INTERVAL_MS, 900_000);
  const boundary = Date.parse("2026-12-28T10:15:00+01:00");
  for (const elapsed of [0, 30_000, 300_000, 899_999]) {
    const cutoff = resultCutoff(boundary + elapsed);
    assert.equal(cutoff.getTime(), boundary);
    assert.equal(nextResultDelay(cutoff, boundary + elapsed), 900_000 - elapsed);
  }
  assert.equal(resultCutoff(boundary - 1).getTime(), boundary - 900_000);
  assert.equal(resultCutoff(boundary + 900_000).getTime(), boundary + 900_000);
});

test("a result request that crosses the boundary can catch up immediately", () => {
  const midnight = Date.parse("2027-01-01T00:00:00+01:00");
  assert.equal(nextResultDelay(resultCutoff(midnight - 1), midnight + 50), 0);
  assert.equal(resultCutoff(midnight).getTime(), midnight);
});
