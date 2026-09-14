import assert from "node:assert/strict";
import { test } from "node:test";
import { sendPasswordResetEmail } from "../lib/password-reset-email";

test("password reset email delivery", async (t) => {
  const previous = {
    key: process.env.RESEND_API_KEY,
    address: process.env.EMAIL_FROM_ADDRESS,
    name: process.env.EMAIL_FROM_NAME,
    fetch: globalThis.fetch,
  };
  t.after(() => {
    for (const [key, value] of Object.entries({
      RESEND_API_KEY: previous.key,
      EMAIL_FROM_ADDRESS: previous.address,
      EMAIL_FROM_NAME: previous.name,
    })) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    globalThis.fetch = previous.fetch;
  });
  process.env.RESEND_API_KEY = "test-api-key";
  process.env.EMAIL_FROM_ADDRESS = "sender@example.com";
  process.env.EMAIL_FROM_NAME = "Academic Portal";

  await t.test("sends the reset link to the account email using the configured sender", async () => {
    globalThis.fetch = async (input, init) => {
      assert.equal(input, "https://api.resend.com/emails");
      assert.equal(init?.method, "POST");
      assert.equal(new Headers(init?.headers).get("Authorization"), "Bearer test-api-key");
      const body = JSON.parse(String(init?.body));
      assert.equal(body.from, "Academic Portal <sender@example.com>");
      assert.deepEqual(body.to, ["voter@example.com"]);
      assert.ok(body.text.includes("http://localhost:3000/api/auth/reset-password/test-token"));
      assert.ok(body.text.includes("30 minutes"));
      assert.ok(init?.signal);
      return new Response(JSON.stringify({ id: "test-id" }), { status: 200 });
    };
    await sendPasswordResetEmail("voter@example.com", "http://localhost:3000/api/auth/reset-password/test-token");
  });

  await t.test("rejects failed delivery without exposing the provider body", async () => {
    globalThis.fetch = async () => new Response("sensitive-provider-details", { status: 403 });
    await assert.rejects(sendPasswordResetEmail("voter@example.com", "test-link"),
      { message: "Password reset email delivery failed (HTTP 403)." });
  });

  await t.test("propagates a network failure", async () => {
    globalThis.fetch = async () => { throw new Error("Network unavailable"); };
    await assert.rejects(sendPasswordResetEmail("voter@example.com", "test-link"),
      { message: "Network unavailable" });
  });

  await t.test("fails before sending when configuration is missing", async () => {
    delete process.env.RESEND_API_KEY;
    globalThis.fetch = async () => { assert.fail("Must not send without credentials"); };
    await assert.rejects(sendPasswordResetEmail("voter@example.com", "test-link"),
      { message: "Password reset email is not configured." });
  });
});
