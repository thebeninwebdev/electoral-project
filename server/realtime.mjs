import { WebSocketServer, WebSocket } from "ws";

// Only invalidation signals leave this process, never change documents or ballots.
export function createResultsSocket({ allowedOrigin, debounceMs = 150 } = {}) {
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 1024,
    perMessageDeflate: false,
  });
  let available = false;
  let pending;
  function send(client, message) {
    if (client.readyState !== WebSocket.OPEN) return;
    if (client.bufferedAmount > 65536) {
      client.terminate();
      return;
    }
    client.send(JSON.stringify(message));
  }
  function broadcast(message) {
    for (const client of wss.clients) send(client, message);
  }
  const heartbeat = setInterval(() => {
    for (const client of wss.clients) {
      if (client.alive === false) {
        client.terminate();
        continue;
      }
      client.alive = false;
      client.ping();
    }
  }, 25000);
  heartbeat.unref();
  wss.on("connection", (client) => {
    client.alive = true;
    client.on("pong", () => {
      client.alive = true;
    });
    client.on("error", () => client.terminate());
    // This is a read-only channel. Votes still go through authenticated HTTP.
    client.on("message", () => client.close(1008, "Read-only channel"));
    send(client, { type: "status", available });
  });
  return {
    upgrade(request, socket, head) {
      let origin;
      try {
        origin = new URL(request.headers.origin).origin;
      } catch {
        socket.destroy();
        return;
      }
      const expected =
        allowedOrigin ||
        (origin.startsWith("https:") ? "https://" : "http://") +
          request.headers.host;
      if (origin !== expected) {
        socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
        socket.destroy();
        return;
      }
      wss.handleUpgrade(request, socket, head, (client) =>
        wss.emit("connection", client, request),
      );
    },
    setAvailable(value) {
      if (available === value) return;
      available = value;
      broadcast({ type: "status", available });
    },
    invalidate() {
      if (pending) return;
      pending = setTimeout(() => {
        pending = undefined;
        broadcast({ type: "results-changed" });
      }, debounceMs);
    },
    async close() {
      clearInterval(heartbeat);
      clearTimeout(pending);
      for (const client of wss.clients) client.terminate();
      await new Promise((resolve) => wss.close(resolve));
    },
  };
}

export function watchResults(db, socket) {
  let stopped = false,
    stream,
    retry;
  const collections = [
    "anonymous_ballots",
    "election_events",
    "election_races",
    "candidates",
    "political_parties",
  ];
  async function run() {
    try {
      stream = db.watch([{ $match: { "ns.coll": { $in: collections } } }], {
        maxAwaitTimeMS: 1000,
      });
      // Establish the cursor before declaring the feed ready.
      const first = await stream.tryNext();
      if (stopped) return;
      socket.setAvailable(true);
      socket.invalidate(); // Resynchronise after a reconnect; never depend on missed deltas.
      if (first) socket.invalidate();
      while (!stopped) {
        const change = await stream.tryNext();
        if (change) socket.invalidate();
      }
    } catch {
      if (!stopped) socket.setAvailable(false);
    } finally {
      await stream?.close().catch(() => {});
      if (!stopped) retry = setTimeout(run, 5000);
    }
  }
  void run();
  return async () => {
    stopped = true;
    clearTimeout(retry);
    await stream?.close().catch(() => {});
  };
}
