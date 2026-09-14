import assert from "node:assert/strict";
import { test } from "node:test";
import http from "node:http";
import { once } from "node:events";
import { WebSocket } from "ws";
import { createResultsSocket, watchResults } from "../server/realtime.mjs";

test("public socket broadcasts batched invalidation, rejects writes and foreign origins", async () => {
  const feed = createResultsSocket({
    allowedOrigin: "http://localhost",
    debounceMs: 10,
  });
  const server = http.createServer();
  server.on("upgrade", (req, socket, head) => feed.upgrade(req, socket, head));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = "ws://127.0.0.1:" + server.address().port;
  const client = new WebSocket(url, { origin: "http://localhost" });
  try {
    const [initial] = await once(client, "message");
    assert.deepEqual(JSON.parse(initial), { type: "status", available: false });
    const ready = once(client, "message");
    feed.setAvailable(true);
    assert.deepEqual(JSON.parse((await ready)[0]), {
      type: "status",
      available: true,
    });
    const changed = once(client, "message");
    feed.invalidate();
    feed.invalidate();
    feed.invalidate();
    assert.deepEqual(JSON.parse((await changed)[0]), {
      type: "results-changed",
    });
    const closed = once(client, "close");
    client.send("vote");
    assert.equal((await closed)[0], 1008);
    const denied = new WebSocket(url, { origin: "https://foreign.example" });
    denied.on("error", () => {});
    const [response] = await new Promise((resolve) =>
      denied.on("unexpected-response", (_req, res) => {
        resolve([res]);
        res.resume();
        denied.terminate();
      }),
    );
    assert.equal(response.statusCode, 403);
    const reconnected = new WebSocket(url, { origin: "http://localhost" });
    assert.deepEqual(JSON.parse((await once(reconnected, "message"))[0]), {
      type: "status",
      available: true,
    });
    reconnected.terminate();
  } finally {
    client.terminate();
    await feed.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("watcher establishes cursor, reacts to stored changes, and never forwards ballot documents", async () => {
  const states = [],
    messages = [];
  let reads = 0,
    release;
  const stream = {
    async tryNext() {
      reads++;
      if (reads === 1) return null;
      if (reads === 2)
        return { fullDocument: { receipt: "private", candidateId: "private" } };
      return new Promise((resolve) => {
        release = resolve;
      });
    },
    async close() {
      release?.(null);
    },
  };
  const stop = watchResults(
    {
      watch(pipeline) {
        assert(pipeline[0].$match["ns.coll"].$in.includes("anonymous_ballots"));
        assert(
          !pipeline[0].$match["ns.coll"].$in.includes("race_participation"),
        );
        return stream;
      },
    },
    {
      setAvailable: (v) => states.push(v),
      invalidate: (...args) => messages.push(args),
    },
  );
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.deepEqual(states, [true]);
  assert.deepEqual(messages, [[], []]);
  await stop();
});
