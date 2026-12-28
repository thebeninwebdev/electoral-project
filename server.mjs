import http from "node:http";
import next from "next";
import nextEnv from "@next/env";

const dev = process.argv.includes("--dev");
process.env.NODE_ENV = dev ? "development" : "production";
nextEnv.loadEnvConfig(process.cwd(), dev);
const port = Number(process.env.PORT || 3000);
const hostname = process.env.HOSTNAME || "0.0.0.0";
const app = next({ dev, hostname, port, webpack: dev });
await app.prepare();
const handle = app.getRequestHandler();
const upgrade = app.getUpgradeHandler();
const server = http.createServer((req, res) => {
  void handle(req, res);
});
server.on("upgrade", (req, socket, head) => {
  // Never signal individual ballot changes, including to older clients.
  if (req.url?.split("?")[0] === "/ws/results") return socket.destroy();
  void upgrade(req, socket, head);
});
server.listen(port, hostname, () =>
  console.log("Electoral server ready on port " + port),
);
let closing = false;
async function close() {
  if (closing) return;
  closing = true;
  const deadline = setTimeout(() => process.exit(1), 8000);
  deadline.unref();
  server.close();
  await app.close();
  process.exit(0);
}
process.on("SIGTERM", close);
process.on("SIGINT", close);
