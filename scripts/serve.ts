import { serve } from "@hono/node-server";
import { loadEnv } from "vite";
const env = { ...loadEnv("production", process.cwd(), ""), ...process.env };
// Production bundles contain the UI and the same API used during development.
const { default: worker } = await import("../dist/server/index.js" as string);
serve(
  {
    hostname: "127.0.0.1",
    port: Number(env.PORT) || 8787,
    fetch: (r) => worker.fetch(r, env),
  },
  (info) => console.log(`Relay is running at http://127.0.0.1:${info.port}`),
);
