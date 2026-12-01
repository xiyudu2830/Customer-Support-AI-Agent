import { api, type RequestContext } from "./app";
import type { Env } from "../shared";
declare const __ASSETS__: Record<string, { body: string; type: string }>;
const securityHeaders = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "microphone=(self), camera=()",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; media-src 'self' blob:; base-uri 'self'; frame-ancestors 'self'; form-action 'self'",
};
export default {
  async fetch(
    request: Request,
    env: Env,
    context?: RequestContext,
  ): Promise<Response> {
    try {
      const path = new URL(request.url).pathname;
      if (path.startsWith("/api/")) return await api(request, env, context);
      if (!["GET", "HEAD"].includes(request.method))
        return new Response("Method not allowed", { status: 405 });
      const asset =
        __ASSETS__[path] ||
        (!path.includes(".") ? __ASSETS__["/index.html"] : null);
      if (!asset) return new Response("Not found", { status: 404 });
      return new Response(request.method === "HEAD" ? null : asset.body, {
        headers: {
          ...securityHeaders,
          "Content-Type": asset.type,
          "Cache-Control": path.startsWith("/assets/")
            ? "public, max-age=31536000, immutable"
            : "no-cache",
        },
      });
    } catch {
      return Response.json(
        { error: "Relay is temporarily unavailable. Please retry." },
        { status: 503 },
      );
    }
  },
};
