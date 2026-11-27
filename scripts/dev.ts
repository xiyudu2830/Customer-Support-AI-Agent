import { createServer } from "vite";
import { serve } from "@hono/node-server";
import { api } from "../src/server/app";
import { loadEnv } from "vite";
const env = loadEnv("development", process.cwd(), "");
const backend = serve({
  port: 8787,
  hostname: "127.0.0.1",
  fetch: (r) => api(r, { ...env, DEV_ORIGIN: "http://127.0.0.1:5173" }),
});
const vite = await createServer();
await vite.listen();
vite.printUrls();
async function close() {
  backend.close();
  await vite.close();
  process.exit(0);
}
process.on("SIGINT", close);
process.on("SIGTERM", close);
