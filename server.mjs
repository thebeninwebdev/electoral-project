import http from "node:http";
import next from "next";
import nextEnv from "@next/env";
import { MongoClient } from "mongodb";
import { createResultsSocket, watchResults } from "./server/realtime.mjs";

const dev = process.argv.includes("--dev");
process.env.NODE_ENV = dev ? "development" : "production";
nextEnv.loadEnvConfig(process.cwd(), dev);
const port = Number(process.env.PORT || 3000);
const hostname = process.env.HOSTNAME || "0.0.0.0";
const app = next({ dev, hostname, port, webpack: dev });
await app.prepare();
const handle = app.getRequestHandler();
const upgrade = app.getUpgradeHandler();
const feed = createResultsSocket({
  allowedOrigin: process.env.BETTER_AUTH_URL
    ? new URL(process.env.BETTER_AUTH_URL).origin
    : undefined,
});
const server = http.createServer((req, res) => {
  void handle(req, res);
});
server.on("upgrade", (req, socket, head) => {
  if (req.url?.split("?")[0] === "/ws/results") feed.upgrade(req, socket, head);
  else void upgrade(req, socket, head);
});
let client, stopWatch;
if (process.env.MONGODB_URI) {
  client = new MongoClient(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  });
  stopWatch = watchResults(
    client.db(process.env.MONGODB_DB || "electoral_voting"),
    feed,
  );
}
server.listen(port, hostname, () =>
  console.log(
    "Electoral server ready on port " + port + " (WebSocket: /ws/results)",
  ),
);
let closing = false;
async function close() {
  if (closing) return;
  closing = true;
  const deadline = setTimeout(() => process.exit(1), 8000);
  deadline.unref();
  await feed.close();
  server.close();
  await stopWatch?.();
  await client?.close();
  await app.close();
  process.exit(0);
}
process.on("SIGTERM", close);
process.on("SIGINT", close);
