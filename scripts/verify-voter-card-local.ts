import assert from "node:assert/strict";
import test, { afterEach, before, beforeEach } from "node:test";
import { indexedDB } from "fake-indexeddb";

Object.defineProperty(globalThis, "window", {
  configurable: true,
  value: { indexedDB },
});

let storage: typeof import("../lib/demo/voter-card-local-db");

const values = { firstName: "Ada", middleName: "N.", surname: "Okafor" };
const now = Date.parse("2026-12-20T10:00:00.000Z");
const photo = new Blob(["local-photo"], { type: "image/webp" });
const display = {
  voterId: "SIM-LOCAL-TEST",
  firstName: values.firstName,
  middleName: values.middleName,
  surname: values.surname,
  fullName: "Ada N. Okafor",
  issuedAt: new Date(now).toISOString(),
  expiresAt: new Date(now + 15 * 60_000).toISOString(),
};

before(async () => {
  storage = await import("../lib/demo/voter-card-local-db");
});
beforeEach(async () => storage.clearAllLocalVoterCardData());
afterEach(async () => storage.clearAllLocalVoterCardData());

test("drafts keep a processed photo locally and expire after one hour", async () => {
  const saved = await storage.saveVoterCardDraft(values, photo, now);
  assert.equal(saved.expiresAt, now + storage.DRAFT_LIFETIME_MS);

  const restored = await storage.getVoterCardDraft(now + 1_000);
  assert.deepEqual(
    { firstName: restored?.firstName, middleName: restored?.middleName, surname: restored?.surname },
    values,
  );
  assert.equal(restored?.photo?.type, "image/webp");
  assert.equal(await restored?.photo?.text(), "local-photo");

  assert.equal(await storage.getVoterCardDraft(now + storage.DRAFT_LIFETIME_MS), null);
});

test("issued display data and its portrait restore without an activation token", async () => {
  await storage.saveVoterCardDraft(values, photo, now);
  await storage.saveIssuedVoterCardLocally(display, photo);

  const restoredDisplay = await storage.getLatestIssuedVoterCardDisplay(now + 1_000);
  const restoredPhoto = await storage.getIssuedVoterCardPhoto(display.voterId, now + 1_000);

  assert.equal(restoredDisplay?.voterId, display.voterId);
  assert.equal("claimToken" in (restoredDisplay ?? {}), false);
  assert.equal(restoredPhoto?.type, "image/webp");
  assert.equal(await storage.getVoterCardDraft(now + 1_000), null);
});

test("expiry and explicit removal clear both issued stores", async () => {
  await storage.saveIssuedVoterCardLocally(display, photo);
  assert.deepEqual(await storage.purgeExpiredLocalVoterCardData(now + 15 * 60_000), [display.voterId]);
  assert.equal(await storage.getLatestIssuedVoterCardDisplay(now + 15 * 60_000), null);
  assert.equal(await storage.getIssuedVoterCardPhoto(display.voterId, now + 15 * 60_000), null);

  await storage.saveIssuedVoterCardLocally(display, photo);
  await storage.clearIssuedVoterCardLocalData(display.voterId);
  assert.equal(await storage.getLatestIssuedVoterCardDisplay(now + 1_000), null);
  assert.equal(await storage.getIssuedVoterCardPhoto(display.voterId, now + 1_000), null);
});
