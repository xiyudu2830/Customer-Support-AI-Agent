import { runAgent } from "./agent";
import { policies } from "./policies";
import { createStore, newSession, profiles, type ProfileKey } from "./store";
import type { AgentEvent, Env, Scenario } from "../shared";
import { modelProvider } from "./provider";
const json = (
  data: unknown,
  status = 200,
  headers: Record<string, string> = {},
) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
const sessionId = (r: Request) =>
  r.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)relay_session=([a-f0-9-]{36})(?:;|$)/)?.[1];
export interface RequestContext {
  waitUntil(task: Promise<unknown>): void;
}
export async function api(
  request: Request,
  env: Env,
  context?: RequestContext,
): Promise<Response> {
  const url = new URL(request.url),
    path = url.pathname;
  const origin = request.headers.get("origin");
  const developmentOrigin =
    url.hostname === "127.0.0.1" && origin === env.DEV_ORIGIN;
  const configuredFrontend = (env.PUBLIC_APP_ORIGINS || "")
    .split(",")
    .some((entry) => {
      const value = entry.trim();
      try {
        const allowed = new URL(value);
        return (
          allowed.protocol === "https:" &&
          allowed.origin === value &&
          origin === value
        );
      } catch {
        return false;
      }
    });
  if (
    request.method === "POST" &&
    origin &&
    origin !== url.origin &&
    !developmentOrigin &&
    !configuredFrontend
  )
    return json({ error: "Origin not allowed" }, 403);
  if (path === "/api/health")
    return json({
      status: "ok",
      mode: modelProvider(env).enabled ? "live" : "demo",
      provider: modelProvider(env).enabled ? modelProvider(env).id : "demo",
      model: modelProvider(env).enabled
        ? modelProvider(env).model
        : "Grounded demo",
      retrieval: env.QDRANT_URL ? "qdrant" : "embedded",
      storage: env.DB ? "D1 · durable" : "process memory · local demo",
      policies: policies.length,
      fallback: modelProvider(env).fallbackEnabled ? "openai" : null,
    });
  const store = createStore(env);
  if (path === "/api/policies" && request.method === "GET")
    return json({ policies });
  if (path === "/api/session" && request.method === "GET") {
    const id = sessionId(request),
      existing = id ? await store.get(id) : null;
    if (existing) return json(existing);
    const session = await newSession(env);
    return json(session, 200, { "Set-Cookie": cookie(session.id, url) });
  }
  if (path === "/api/session" && request.method === "POST") {
    const body = await parseBody(request);
    if (!body) return json({ error: "Invalid request" }, 400);
    const key = String(body.profile || "pro");
    if (!Object.hasOwn(profiles, key))
      return json({ error: "Unknown demo profile" }, 400);
    const session = await newSession(env, key as ProfileKey);
    return json(session, 200, { "Set-Cookie": cookie(session.id, url) });
  }
  if (path === "/api/interrupt" && request.method === "POST") {
    const id = sessionId(request),
      body = await parseBody(request);
    if (!id) return json({ error: "Session expired." }, 401);
    if (typeof body?.turnId !== "string")
      return json({ error: "A turn ID is required." }, 400);
    for (let attempt = 0; attempt < 3; attempt++) {
      const current = await store.get(id);
      if (!current) return json({ error: "Session expired." }, 401);
      if (current.activeTurn !== body.turnId)
        return json({ interrupted: false });
      const expected = current.revision;
      current.activeTurn = undefined;
      current.busyUntil = 0;
      current.revision++;
      current.messages.push({
        id: crypto.randomUUID(),
        role: "assistant",
        content: "Response interrupted. You can continue in this session.",
        interrupted: true,
        createdAt: new Date().toISOString(),
      });
      if (await store.save(current, expected))
        return json({ interrupted: true });
    }
    return json(
      {
        error: "The turn changed while stopping. Please retry.",
        code: "INTERRUPT_CONFLICT",
      },
      409,
    );
  }
  if (path === "/api/chat" && request.method === "POST") {
    const id = sessionId(request),
      session = id ? await store.get(id) : null;
    if (!session)
      return json(
        { error: "Session expired. Please start a new session." },
        401,
      );
    const body = await parseBody(request);
    if (
      !body ||
      typeof body.message !== "string" ||
      !body.message.trim() ||
      body.message.length > 4000
    )
      return json(
        { error: "Send a message between 1 and 4,000 characters." },
        400,
      );
    const message = body.message.trim();
    if ((session.busyUntil || 0) > Date.now())
      return json(
        {
          error:
            "Another response is still finishing. Please retry in a moment.",
          code: "SESSION_BUSY",
        },
        409,
      );
    if (session.messages.length >= 100)
      return json(
        { error: "This demo session is full. Start a new session." },
        429,
      );
    const now = Date.now(),
      recent = session.messages.filter(
        (m) => m.role === "user" && now - Date.parse(m.createdAt) < 60000,
      );
    if (recent.length >= 12)
      return json(
        { error: "Please wait a minute before sending more messages." },
        429,
      );
    const revision = session.revision;
    session.revision++;
    session.busyUntil = Date.now() + 60000;
    const turnId =
      typeof body.turnId === "string" && /^[a-f0-9-]{36}$/.test(body.turnId)
        ? body.turnId
        : crypto.randomUUID();
    session.activeTurn = turnId;
    // Optimistic lock prevents two concurrent turns from committing the same revision.
    session.messages.push({
      id: crypto.randomUUID(),
      role: "user",
      content: message,
      mode: body.mode === "voice" ? "voice" : "chat",
      createdAt: new Date().toISOString(),
    });
    if (!(await store.save(session, revision)))
      return json(
        {
          error: "Another message is in progress. Please retry.",
          code: "SESSION_BUSY",
        },
        409,
      );
    const channel = new TransformStream(),
      writer = channel.writable.getWriter(),
      encoder = new TextEncoder();
    const abort = new AbortController();
    request.signal.addEventListener("abort", () => abort.abort(), {
      once: true,
    });
    let disconnected = false;
    const pending: Promise<unknown>[] = [];
    const emit = (event: AgentEvent) => {
      if (disconnected) return;
      const p = writer
        .write(
          encoder.encode(
            `event: ${event.type}\ndata: ${JSON.stringify(event.data)}\n\n`,
          ),
        )
        .catch(() => {
          disconnected = true;
          abort.abort();
        });
      pending.push(p);
    };
    const mode = body.mode === "voice" ? "voice" : "chat",
      scenario = (
        ["timeout", "rate_limit", "tool_failure"].includes(
          String(body.scenario),
        )
          ? body.scenario
          : "none"
      ) as Scenario;
    const task = (async () => {
      try {
        const result = await runAgent(
          { ...session, messages: session.messages.slice(0, -1) },
          message,
          mode,
          scenario,
          env,
          abort.signal,
          emit,
          false,
          async (action) => {
            if (!session.actions.some((a) => a.id === action.id))
              session.actions.push(action);
            const expected = session.revision;
            session.revision++;
            if (!(await store.save(session, expected)))
              throw new Error(
                "Could not commit the simulated action. Reload your session.",
              );
          },
        );
        session.messages.push(result);
        if (
          result.action &&
          !session.actions.some((a) => a.id === result.action!.id)
        )
          session.actions.push(result.action);
        const expected = session.revision;
        session.revision++;
        session.busyUntil = 0;
        session.activeTurn = undefined;
        if (!(await store.save(session, expected)))
          throw new Error(
            "Session changed while this response was running. Reload to restore the latest turn.",
          );
        emit({ type: "done", data: { message: result, session } });
      } catch (e) {
        const current = await store.get(session.id);
        // An explicit interrupt or newer turn owns the persisted session now.
        // A stale task must never overwrite its state, even after a failed CAS.
        if (!current || current.activeTurn !== turnId) return;
        if (abort.signal.aborted) {
          current.messages.push({
            id: crypto.randomUUID(),
            role: "assistant",
            content: "Response interrupted. You can continue in this session.",
            interrupted: true,
            createdAt: new Date().toISOString(),
          });
        } else
          emit({
            type: "error",
            data: {
              message:
                e instanceof Error
                  ? e.message
                  : "Request failed. Please try again.",
            },
          });
        const expected = current.revision;
        current.revision++;
        current.busyUntil = 0;
        current.activeTurn = undefined;
        await store.save(current, expected);
      } finally {
        await Promise.allSettled(pending);
        try {
          await writer.close();
        } catch {
          /* disconnected */
        }
      }
    })();
    // Keep lease cleanup and receipt persistence alive after a Worker client disconnects.
    context?.waitUntil(task);
    return new Response(channel.readable, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
  return json({ error: "Not found" }, 404);
}
function cookie(id: string, url: URL) {
  return `relay_session=${id}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800${url.protocol === "https:" ? "; Secure" : ""}`;
}
async function parseBody(
  request: Request,
): Promise<Record<string, unknown> | null> {
  if (!request.headers.get("content-type")?.includes("application/json"))
    return null;
  // Bound streamed bodies, including requests without Content-Length.
  const reader = request.body?.getReader();
  if (!reader) return null;
  let size = 0,
    text = "";
  const decoder = new TextDecoder();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 16384) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
  try {
    const result = JSON.parse(text + decoder.decode());
    return result && typeof result === "object" && !Array.isArray(result)
      ? result
      : null;
  } catch {
    return null;
  }
}
