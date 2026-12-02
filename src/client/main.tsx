import React, { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import Markdown from "react-markdown";
import {
  Activity,
  AudioLines,
  BookOpen,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FlaskConical,
  Headphones,
  History,
  Layers3,
  LoaderCircle,
  MessageSquare,
  Mic,
  MoreHorizontal,
  PanelBottom,
  PanelLeftClose,
  Plus,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Square,
  Terminal,
  Trash2,
  TriangleAlert,
  UserRound,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import { useVoice } from "./useVoice";
import { requestChat, interruptChat } from "./transport";
import { SCENARIO_LABELS } from "../shared";
import { ActionReceipt } from "./ActionReceipt";
import { workflowFor } from "./workflow";
import type {
  AgentEvent,
  Citation,
  Message,
  Metrics,
  Scenario,
  Session,
  Step,
  Trace,
} from "../shared";
import "./styles.css";
type View = "playground" | "knowledge" | "history" | "settings";
type Health = {
  mode: string;
  model: string;
  retrieval: string;
  storage: string;
  policies: number;
  fallback?: string | null;
};
const starters = [
  {
    icon: CreditIcon,
    title: "Check refund eligibility",
    text: "Am I eligible for a refund on my plan?",
    tag: "Billing & refunds",
  },
  {
    icon: Layers3,
    title: "Understand my plan",
    text: "What does my subscription plan include?",
    tag: "Plans & account",
  },
  {
    icon: Terminal,
    title: "Connect the API",
    text: "How do I integrate the API and handle rate limits?",
    tag: "Technical support",
  },
];
function CreditIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="M3 10h18M7 15h4" />
    </svg>
  );
}
function Logo({ small = false }: { small?: boolean }) {
  return (
    <span className={`relay-mark ${small ? "small" : ""}`}>
      <svg viewBox="0 0 32 32" fill="none">
        <path
          d="M5 17h6l4-10v18l5-11h7"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
function App() {
  const [session, setSession] = useState<Session | null>(null),
    [health, setHealth] = useState<Health | null>(null),
    [connection, setConnection] = useState<"connecting" | "ready" | "failed">(
      "connecting",
    ),
    [messages, setMessages] = useState<Message[]>([]),
    [input, setInput] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [view, setView] = useState<View>("playground"),
    [drawer, setDrawer] = useState(false),
    [tab, setTab] = useState<"trace" | "metrics" | "events">("trace"),
    [scenario, setScenario] = useState<Scenario>("none"),
    [guide, setGuide] = useState(false),
    [policy, setPolicy] = useState<Citation | null>(null),
    [policies, setPolicies] = useState<Omit<Citation, "score">[]>([]),
    [query, setQuery] = useState(""),
    [profile, setProfile] = useState("pro"),
    [resetting, setResetting] = useState(false),
    [copied, setCopied] = useState(""),
    [selectedId, setSelectedId] = useState<string | null>(null),
    [mobileNav, setMobileNav] = useState(false);
  const controller = useRef<AbortController | null>(null),
    activeTurn = useRef<string | null>(null),
    interruption = useRef<Promise<void>>(Promise.resolve()),
    generation = useRef(0),
    resettingRef = useRef(false),
    conversationScroll = useRef<HTMLDivElement>(null),
    followConversation = useRef(true),
    modal = useRef<HTMLElement>(null),
    textarea = useRef<HTMLTextAreaElement>(null),
    sendRef = useRef<(text: string, mode?: "chat" | "voice") => Promise<void>>(
      async () => {},
    );
  const stop = useCallback(() => {
    if (!controller.current) return;
    if (activeTurn.current) {
      interruption.current = interruptChat(activeTurn.current);
      void interruption.current.catch(() => {});
      activeTurn.current = null;
    }
    generation.current++;
    controller.current?.abort();
    controller.current = null;
    setBusy(false);
    setMessages((old) =>
      old.map((m, i) =>
        i === old.length - 1 && m.role === "assistant"
          ? {
              ...m,
              interrupted: true,
              steps: m.steps?.map((step) =>
                step.status === "running"
                  ? {
                      ...step,
                      status: "error",
                      detail: "Interrupted before completion",
                    }
                  : step,
              ),
              content:
                m.content ||
                "Response interrupted. Continue whenever you’re ready.",
            }
          : m,
      ),
    );
  }, []);
  const voice = useVoice((text) => void sendRef.current(text, "voice"), stop);
  async function load() {
    setConnection("connecting");
    setError("");
    try {
      const [s, h, p] = await Promise.all([
        fetch(`/api/session?fresh=${crypto.randomUUID()}`, {
          cache: "no-store",
        }).then(checkJSON),
        fetch(`/api/health?fresh=${crypto.randomUUID()}`, {
          cache: "no-store",
        }).then(checkJSON),
        fetch("/api/policies").then(checkJSON),
      ]);
      setSession(s);
      setProfile(s.profile.id.replace("cus_demo_", ""));
      setMessages(s.messages);
      setHealth(h);
      setPolicies(p.policies);
      setConnection("ready");
    } catch (e) {
      setConnection("failed");
      setError(
        e instanceof Error
          ? e.message
          : "Could not connect to the support service.",
      );
    }
  }
  useEffect(() => {
    void load();
  }, []);
  useEffect(() => {
    const scroll = conversationScroll.current;
    if (scroll && followConversation.current)
      scroll.scrollTo({ top: scroll.scrollHeight, behavior: "auto" });
  }, [messages, busy]);
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setGuide(false);
        setPolicy(null);
        setDrawer(false);
        setMobileNav(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setView("playground");
        textarea.current?.focus();
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);
  useEffect(() => {
    if (!guide && !policy) return;
    const dialog = modal.current;
    if (!dialog) return;
    const previous = document.activeElement as HTMLElement | null;
    const focusable = () =>
      Array.from(
        dialog.querySelectorAll<HTMLElement>(
          "button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex='0']",
        ),
      );
    focusable()[0]?.focus({ preventScroll: true });
    const containFocus = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const elements = focusable(),
        first = elements[0],
        last = elements.at(-1);
      if (!first || !last) return;
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          !dialog.contains(document.activeElement))
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last ||
          !dialog.contains(document.activeElement))
      ) {
        event.preventDefault();
        first.focus();
      }
    };
    dialog.addEventListener("keydown", containFocus);
    return () => {
      dialog.removeEventListener("keydown", containFocus);
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [guide, policy]);
  async function reset(key = profile) {
    if (resettingRef.current) return;
    resettingRef.current = true;
    setResetting(true);
    if (busy) stop();
    voice.stop();
    setError("");
    try {
      const pendingInterruption = interruption.current;
      try {
        await pendingInterruption;
      } finally {
        if (interruption.current === pendingInterruption)
          interruption.current = Promise.resolve();
      }
      const s = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: key }),
      }).then(checkJSON);
      setSession(s);
      setProfile(s.profile.id.replace("cus_demo_", ""));
      setScenario("none");
      setMessages([]);
      setInput("");
      setSelectedId(null);
      setView("playground");
    } catch (e) {
      setError(String(e));
    } finally {
      resettingRef.current = false;
      setResetting(false);
    }
  }
  async function send(text: string, mode: "chat" | "voice" = "chat") {
    const content = text.trim();
    if (!content || !session || resettingRef.current || connection !== "ready")
      return;
    if (controller.current) {
      stop();
    }
    voice.silence();
    setView("playground");
    setError("");
    setInput("");
    setBusy(true);
    followConversation.current = true;
    const id = ++generation.current,
      abort = new AbortController();
    controller.current = abort;
    const assistantId = crypto.randomUUID();
    activeTurn.current = assistantId;
    setSelectedId(assistantId);
    setMessages((old) => [
      ...old,
      {
        id: crypto.randomUUID(),
        role: "user",
        content,
        mode,
        createdAt: new Date().toISOString(),
      },
      {
        id: assistantId,
        role: "assistant",
        content: "",
        steps: [],
        createdAt: new Date().toISOString(),
      },
    ]);
    const update = (fn: (m: Message) => Message) => {
      if (id === generation.current)
        setMessages((old) =>
          old.map((m) => (m.id === assistantId ? fn(m) : m)),
        );
    };
    try {
      const pendingInterruption = interruption.current;
      try {
        await pendingInterruption;
      } finally {
        if (interruption.current === pendingInterruption)
          interruption.current = Promise.resolve();
      }
      abort.signal.throwIfAborted();
      const response = await requestChat(
        { message: content, mode, scenario, turnId: assistantId },
        abort.signal,
      );
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || `Request failed (${response.status})`);
      }
      if (!response.body) throw new Error("No response stream received.");
      const reader = response.body.getReader(),
        decoder = new TextDecoder();
      let buffer = "",
        completed = false;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const blocks = buffer.split("\n\n");
        buffer = blocks.pop() || "";
        for (const block of blocks) {
          const line = block.split("\n").find((l) => l.startsWith("data: "));
          if (!line) continue;
          const type = block.match(/^event: (.+)/m)?.[1] as AgentEvent["type"],
            data = JSON.parse(line.slice(6));
          if (id !== generation.current) continue;
          if (type === "delta")
            update((m) => ({ ...m, content: m.content + data.text }));
          if (type === "step")
            update((m) => ({
              ...m,
              steps: m.steps?.some((s) => s.id === data.id)
                ? m.steps.map((s) => (s.id === data.id ? data : s))
                : [...(m.steps || []), data],
            }));
          if (type === "sources") update((m) => ({ ...m, citations: data }));
          if (type === "metrics") update((m) => ({ ...m, metrics: data }));
          if (type === "trace") update((m) => ({ ...m, trace: data }));
          if (type === "action") update((m) => ({ ...m, action: data }));
          if (type === "done") {
            completed = true;
            activeTurn.current = null;
            update(() => ({ ...data.message, id: assistantId }));
            setSession(data.session);
            if (mode === "voice") voice.speak(data.message.content);
          }
          if (type === "error") throw new Error(data.message);
        }
      }
      if (!completed && !abort.signal.aborted)
        throw new Error(
          "Connection ended early. Retry your question; the session is preserved.",
        );
    } catch (e) {
      if (!abort.signal.aborted) {
        const msg =
          e instanceof Error
            ? e.message
            : "Something went wrong. Please retry.";
        setError(msg);
        update((m) => ({
          ...m,
          content:
            m.content || "I couldn’t complete this request. Please try again.",
          interrupted: true,
        }));
      }
    } finally {
      if (id === generation.current) {
        setBusy(false);
        controller.current = null;
        activeTurn.current = null;
      }
    }
  }
  sendRef.current = send;
  const latest = messages.filter((m) => m.role === "assistant").at(-1),
    selected = messages.find((m) => m.id === selectedId) || latest;
  const running = latest?.steps?.find((s) => s.status === "running");
  const workflow = workflowFor(latest);
  const completed = workflow.filter((stage) => stage.status === "done").length;
  const metric = selected?.metrics;
  const customer = session?.profile;
  const initials =
    customer?.name
      .split(" ")
      .map((name) => name[0])
      .join("")
      .slice(0, 2) || "…";
  const nav = [
    { id: "playground" as View, label: "Support desk", icon: MessageSquare },
    { id: "knowledge" as View, label: "Knowledge base", icon: BookOpen },
    { id: "history" as View, label: "Session history", icon: History },
  ];
  async function copy(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(""), 1800);
    } catch {
      setError("Clipboard access is unavailable in this browser.");
    }
  }
  function exportSession() {
    const blob = new Blob([JSON.stringify(session, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `relay-session-${session?.id.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "mobile-open" : ""}`}>
        <a className="brand" href="/" aria-label="Relay home">
          <Logo />
          <span>
            relay<span className="brand-period">.</span>
          </span>
        </a>
        <button className="workspace" onClick={() => setView("settings")}>
          <span className="workspace-avatar">
            {customer?.company[0] || "R"}
          </span>
          <span>
            {customer?.company || "Connecting workspace"}
            <small>Customer support</small>
          </span>
          <ChevronDown size={15} />
        </button>
        <div className="nav-section">WORKSPACE</div>
        <nav>
          {nav.map((n) => (
            <button
              key={n.id}
              className={`nav-item ${view === n.id ? "active" : ""}`}
              onClick={() => {
                setView(n.id);
                setMobileNav(false);
              }}
            >
              <n.icon size={19} />
              {n.label}
              {n.id === "playground" && <span className="nav-count">LIVE</span>}
            </button>
          ))}
        </nav>
        <button
          className="new-session"
          disabled={resetting || !session}
          onClick={() => void reset()}
        >
          <Plus size={17} />
          {resetting ? "Starting conversation…" : "New conversation"}
        </button>
        <div className="sidebar-bottom">
          <div className="build-note">
            <span className="mini-orbit">
              <Sparkles size={18} />
            </span>
            <strong>A little more human.</strong>
            <p>
              Grounded answers.
              <br />
              Thoughtful conversations.
            </p>
            <button onClick={() => setGuide(true)}>
              How Relay works <ExternalLink size={13} />
            </button>
          </div>
          <button
            className={`nav-item ${view === "settings" ? "active" : ""}`}
            onClick={() => setView("settings")}
          >
            <Settings2 size={18} />
            Settings
          </button>
          <button className="sidebar-user" onClick={() => setView("settings")}>
            <span className="user-avatar">{initials}</span>
            <span>
              {customer?.name || "Connecting…"}
              <small>Sample account</small>
            </span>
            <MoreHorizontal size={18} />
          </button>
        </div>
      </aside>
      <main className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="mobile-menu icon-button"
              aria-label="Toggle navigation"
              onClick={() => setMobileNav(!mobileNav)}
            >
              <PanelLeftClose size={20} />
            </button>
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>
              {view === "playground"
                ? "Support desk"
                : view === "knowledge"
                  ? "Knowledge base"
                  : view === "history"
                    ? "Session history"
                    : "Settings"}
            </strong>
          </div>
          <div className="top-actions">
            <span className="environment">
              <span />
              {connection === "connecting"
                ? "Connecting"
                : connection === "failed"
                  ? "Connection unavailable"
                  : health?.mode === "live"
                    ? "Live AI"
                    : "Policy mode"}
            </span>
            <button className="help-button" onClick={() => setGuide(true)}>
              <CircleHelp size={17} />
              <span>Quick guide</span>
            </button>
            <span className="top-avatar">{initials}</span>
          </div>
        </header>
        <div className="page-heading">
          <div>
            <div className="eyebrow">YOUR AI SUPPORT WORKSPACE</div>
            <h1>
              {view === "playground"
                ? "Your support, in one place."
                : view === "knowledge"
                  ? "Every answer starts with evidence."
                  : view === "history"
                    ? "The full conversation, in context."
                    : "Make the workspace yours."}
            </h1>
            <p>
              {view === "playground"
                ? "Get answers, resolve account requests, and pick up where you left off."
                : view === "knowledge"
                  ? "Tier-aware policies power grounded, traceable responses."
                  : view === "history"
                    ? "Chat and voice share one continuous session."
                    : "Explore account scenarios and test graceful recovery."}
            </p>
          </div>
          <button
            className="outline-button"
            disabled={resetting || !session}
            onClick={() => void reset()}
          >
            <Plus size={16} />
            {resetting ? "Starting…" : "New conversation"}
          </button>
        </div>
        {(error || connection === "failed") && (
          <div className="error-banner" role="alert">
            <TriangleAlert size={17} />
            <span>
              {error ||
                "Could not connect to support. Retry to restore your conversation."}
            </span>
            {connection === "failed" && (
              <button className="retry-connection" onClick={() => void load()}>
                Retry connection
              </button>
            )}
            <button onClick={() => setError("")} aria-label="Dismiss error">
              <X size={16} />
            </button>
          </div>
        )}
        {scenario !== "none" && (
          <div className="simulation-banner" role="status">
            <FlaskConical size={20} />
            <div>
              <strong>Service test active: {SCENARIO_LABELS[scenario]}</strong>
              <p>
                Upcoming messages use a simulated failure. Turn this off for
                normal support.
              </p>
            </div>
            <button disabled={busy} onClick={() => setScenario("none")}>
              Return to normal
            </button>
          </div>
        )}
        {view === "playground" ? (
          <div className="workspace-grid">
            <section className="conversation-panel">
              <div className="panel-header">
                <div className="agent-identity">
                  <Logo small />
                  <div>
                    <strong>Relay assistant</strong>
                    <span>
                      <i />
                      {connection !== "ready"
                        ? connection === "failed"
                          ? "Support connection unavailable"
                          : "Connecting to support"
                        : resetting
                          ? "Starting a conversation"
                          : busy
                            ? "Working on your request"
                            : "Ready to help"}
                    </span>
                  </div>
                </div>
                <div
                  className="mode-switch"
                  role="group"
                  aria-label="Conversation mode"
                >
                  <button
                    className={!voice.active ? "selected" : ""}
                    aria-pressed={!voice.active}
                    onClick={() => voice.stop()}
                  >
                    <MessageSquare size={15} />
                    Chat
                  </button>
                  <button
                    className={voice.active ? "selected" : ""}
                    aria-pressed={voice.active}
                    disabled={connection !== "ready" || resetting}
                    onClick={() =>
                      voice.active ? voice.stop() : void voice.start()
                    }
                  >
                    <AudioLines size={16} />
                    Voice
                  </button>
                </div>
              </div>
              {voice.error && (
                <div className="voice-error" role="alert">
                  {voice.error}
                  <button
                    onClick={voice.clearError}
                    aria-label="Dismiss voice error"
                  >
                    <X size={15} />
                  </button>
                </div>
              )}
              {voice.active && (
                <div className="voice-panel">
                  <div className="voice-status">
                    <span className="mic-circle">
                      <Mic size={18} />
                    </span>
                    <span>
                      <strong>
                        {voice.speaking
                          ? "Relay is speaking"
                          : busy
                            ? "Working on it"
                            : voice.listening
                              ? "Listening to you"
                              : "Connecting microphone"}
                      </strong>
                      <small>
                        Speak to interrupt · Your session stays in sync
                      </small>
                    </span>
                    <button
                      className="icon-button"
                      onClick={() => {
                        voice.silence();
                        stop();
                      }}
                      aria-label="Interrupt voice response"
                    >
                      <Square size={15} />
                    </button>
                    <button
                      className="icon-button"
                      onClick={() => voice.stop()}
                      aria-label="End voice session"
                    >
                      <X size={17} />
                    </button>
                  </div>
                  <div
                    className="waveform"
                    aria-label="Live microphone audio waveform"
                  >
                    {voice.levels.map((level, i) => (
                      <span key={i} style={{ height: `${level}px` }} />
                    ))}
                  </div>
                  <p className="live-transcript">
                    {voice.transcript ||
                      "Your live transcript will appear here…"}
                  </p>
                </div>
              )}
              <div
                className="conversation-scroll"
                ref={conversationScroll}
                onScroll={(event) => {
                  const scroll = event.currentTarget;
                  followConversation.current =
                    scroll.scrollHeight -
                      scroll.scrollTop -
                      scroll.clientHeight <
                    120;
                }}
                aria-live="polite"
                aria-relevant="additions text"
              >
                {!messages.length ? (
                  <div className="welcome">
                    <div className="welcome-orbit">
                      <Logo />
                    </div>
                    <span className="welcome-kicker">
                      LESS WAITING. MORE RESOLVING.
                    </span>
                    <h2>
                      Hey {session?.profile.name.split(" ")[0] || "there"},
                      let’s sort it out.
                    </h2>
                    <p>
                      From a quick question to the next step.
                      <br />
                      I’m here to help you move forward.
                    </p>
                    <div className="starter-list">
                      {starters.map((s) => (
                        <button
                          key={s.title}
                          className="starter"
                          onClick={() => void send(s.text)}
                          disabled={
                            !session || resetting || connection !== "ready"
                          }
                        >
                          <span className="starter-icon">
                            <s.icon size={20} />
                          </span>
                          <span>
                            <strong>{s.title}</strong>
                            <small>{s.tag}</small>
                          </span>
                          <Plus size={17} />
                        </button>
                      ))}
                    </div>
                    <div className="welcome-trust">
                      <ShieldCheck size={14} />
                      Grounded in your policies. Designed for your peace of
                      mind.
                    </div>
                  </div>
                ) : (
                  <div className="message-list">
                    {messages.map((m) => (
                      <article className={`message ${m.role}`} key={m.id}>
                        <div className="message-avatar">
                          {m.role === "assistant" ? (
                            <Logo small />
                          ) : (
                            <span>{initials}</span>
                          )}
                        </div>
                        <div className="message-body">
                          <div className="message-label">
                            <strong>
                              {m.role === "assistant" ? "Relay" : "You"}
                            </strong>
                            {m.mode === "voice" && (
                              <span className="voice-tag">
                                <Mic size={11} />
                                Voice
                              </span>
                            )}
                            <time>
                              {new Date(m.createdAt).toLocaleTimeString(
                                "en-US",
                                { hour: "2-digit", minute: "2-digit" },
                              )}
                            </time>
                          </div>
                          {m.simulation && (
                            <span className="simulation-tag">
                              <FlaskConical size={13} />
                              Test scenario · {SCENARIO_LABELS[m.simulation]}
                            </span>
                          )}
                          {m.steps && m.steps.length > 0 && (
                            <button
                              className={`step-summary ${m.steps.some((s) => s.status === "error") ? "has-error" : ""}`}
                              onClick={() => {
                                setSelectedId(m.id);
                                setDrawer(true);
                                setTab("events");
                              }}
                            >
                              {m.steps.some((s) => s.status === "running") ? (
                                <LoaderCircle size={14} className="spin" />
                              ) : m.escalated ? (
                                <Headphones size={14} />
                              ) : (
                                <CheckCheck size={15} />
                              )}
                              <span>
                                {m.steps.find((s) => s.status === "running")
                                  ?.name ||
                                  (m.escalated
                                    ? "Handed off for review"
                                    : `${m.steps.filter((s) => s.status === "done").length} steps completed`)}
                              </span>
                              <ChevronRight size={13} />
                            </button>
                          )}
                          {m.content ? (
                            <div className="markdown">
                              <Markdown>{m.content}</Markdown>
                            </div>
                          ) : (
                            <div className="thinking">
                              <span />
                              <span />
                              <span />
                            </div>
                          )}
                          {m.citations && m.citations.length > 0 && (
                            <div className="source-chips">
                              {m.citations.slice(0, 2).map((s, i) => (
                                <button key={s.id} onClick={() => setPolicy(s)}>
                                  <FileText size={12} />
                                  <span>{i + 1}</span>
                                  {s.title}
                                </button>
                              ))}
                            </div>
                          )}
                          {m.action && (
                            <ActionReceipt
                              action={m.action}
                              onCopy={() => void copy(m.action!.id, m.id)}
                            />
                          )}
                          {m.interrupted && (
                            <span className="interrupted">
                              <Square size={11} />
                              Interrupted
                            </span>
                          )}
                          {m.metrics && (
                            <div className="message-footer">
                              <span>
                                <Clock3 size={12} />
                                {(m.metrics.latencyMs / 1000).toFixed(1)}s
                              </span>
                              <button
                                onClick={() => {
                                  setSelectedId(m.id);
                                  setDrawer(true);
                                }}
                              >
                                View trace
                              </button>
                              <button
                                aria-label="Copy answer"
                                onClick={() => void copy(m.content, m.id)}
                              >
                                {copied === m.id ? (
                                  <Check size={13} />
                                ) : (
                                  <Copy size={13} />
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
              {latest?.content && !busy && !resetting && (
                <div
                  className="follow-up-actions"
                  aria-label="Continue the conversation"
                >
                  <span>Next steps</span>
                  {latest.action?.status === "completed" ? (
                    <button
                      onClick={() =>
                        void send(
                          `What is the status of my ${latest.action!.type === "refund" ? "refund" : "cancellation"}?`,
                        )
                      }
                    >
                      Check request status
                    </button>
                  ) : (
                    <button
                      onClick={() =>
                        void send("What does my subscription plan include?")
                      }
                    >
                      Explore my plan
                    </button>
                  )}
                  <button
                    onClick={() =>
                      void send("Where can I download my invoices?")
                    }
                  >
                    Find invoices
                  </button>
                  <button onClick={() => textarea.current?.focus()}>
                    Ask another question
                  </button>
                </div>
              )}
              <div className="composer-area">
                {!messages.length && (
                  <div className="suggestion-hint">
                    <Sparkles size={13} />A good place to start? Ask about your
                    account.
                  </div>
                )}
                <form
                  className={`composer ${busy ? "is-busy" : ""}`}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!busy) void send(input);
                  }}
                >
                  <textarea
                    ref={textarea}
                    aria-label="Message Relay"
                    placeholder={
                      voice.active
                        ? "Type here, or just say it…"
                        : "Ask a question, or tell me what you need…"
                    }
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    rows={2}
                    disabled={connection !== "ready" || resetting}
                    maxLength={4000}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        if (input.trim() && !busy) void send(input);
                      }
                    }}
                  />
                  <div className="composer-toolbar">
                    <span>
                      <ShieldCheck size={13} />
                      {session?.profile.tier.toUpperCase() || "PRO"} plan
                      context
                    </span>
                    <div>
                      <button
                        type="button"
                        className={`mic-button ${voice.active ? "active" : ""}`}
                        aria-label={
                          voice.active ? "End voice mode" : "Start voice mode"
                        }
                        disabled={connection !== "ready" || resetting}
                        onClick={() =>
                          voice.active ? voice.stop() : void voice.start()
                        }
                      >
                        <Mic size={18} />
                      </button>
                      {busy ? (
                        <button
                          className="send-button"
                          type="button"
                          aria-label="Stop response"
                          onClick={stop}
                        >
                          <Square size={15} />
                        </button>
                      ) : (
                        <button
                          className="send-button"
                          aria-label="Send message"
                          type="submit"
                          disabled={
                            !input.trim() ||
                            !session ||
                            resetting ||
                            connection !== "ready"
                          }
                        >
                          <Send size={17} />
                        </button>
                      )}
                    </div>
                  </div>
                </form>
                <div className="composer-note">
                  <span>
                    AI can make mistakes. Always check important details.
                  </span>
                  <span>
                    ↵ to send <i>·</i> shift + ↵ for a new line
                  </span>
                </div>
              </div>
            </section>
            <aside className="context-panel">
              <div className="context-title">
                <span>SESSION CONTEXT</span>
                <span className="live-pill">
                  <i />
                  Live
                </span>
              </div>
              <section className="context-section">
                <div className="section-label">
                  <UserRound size={15} />
                  Customer profile<span>SAMPLE</span>
                </div>
                <div className="customer">
                  <span className="customer-avatar">
                    {session?.profile.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2) || "AM"}
                  </span>
                  <div>
                    <strong>{session?.profile.name || "Alex Morgan"}</strong>
                    <small>{session?.profile.email || "alex@acme.demo"}</small>
                  </div>
                  <ShieldCheck size={17} />
                </div>
                <dl className="profile-data">
                  <div>
                    <dt>Workspace</dt>
                    <dd>{session?.profile.company || "Acme Studio"}</dd>
                  </div>
                  <div>
                    <dt>Subscription</dt>
                    <dd>
                      <span className="plan-badge">
                        {session?.profile.tier || "Pro"}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt>Contract</dt>
                    <dd
                      className={
                        session?.profile.contract === "expired"
                          ? "text-amber"
                          : "text-green"
                      }
                    >
                      <i />
                      {session?.profile.contract || "Active"}
                    </dd>
                  </div>
                </dl>
              </section>
              <section className="context-section">
                <div className="section-label">
                  <Zap size={15} />
                  Agent workflow
                  <span>
                    {completed}/{workflow.length}
                  </span>
                </div>
                <div className="workflow">
                  {workflow.map((s) => {
                    const actual = s;
                    return (
                      <div
                        className={`workflow-step ${actual?.status || ""}`}
                        key={s.id}
                      >
                        <span className="workflow-node">
                          {actual?.status === "done" ? (
                            <Check size={12} />
                          ) : actual?.status === "running" ? (
                            <LoaderCircle size={12} className="spin" />
                          ) : actual?.status === "error" ? (
                            <TriangleAlert size={12} />
                          ) : (
                            <span />
                          )}
                        </span>
                        <div>
                          <strong>{s.name}</strong>
                          <small>
                            {actual?.status === "running"
                              ? "In progress…"
                              : s.sub}
                          </small>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
              <section className="context-section policies-section">
                <div className="section-label">
                  <BookOpen size={15} />
                  Connected knowledge<span>{policies.length || 12}</span>
                </div>
                {(latest?.citations?.length
                  ? latest.citations
                  : policies.filter((p) =>
                      [
                        `refund-${session?.profile.tier || "pro"}`,
                        `api-${session?.profile.tier || "pro"}`,
                        "billing",
                      ].includes(p.id),
                    )
                )
                  .slice(0, 3)
                  .map((p) => (
                    <button
                      className="policy-row"
                      key={p.id}
                      onClick={() =>
                        setPolicy({
                          ...p,
                          score: "score" in p ? Number(p.score) : 0,
                        })
                      }
                    >
                      <span className="document-icon">
                        <FileText size={16} />
                      </span>
                      <span>
                        <strong>{p.title}</strong>
                        <small>{p.section}</small>
                      </span>
                      <ChevronRight size={13} />
                    </button>
                  ))}
                <button
                  className="all-policies"
                  onClick={() => setView("knowledge")}
                >
                  Browse knowledge base <ExternalLink size={12} />
                </button>
              </section>
              <div className="guardrail-note">
                <ShieldCheck size={19} />
                <div>
                  <strong>Confidence over guesswork.</strong>
                  <p>When evidence falls short, Relay brings in a human.</p>
                </div>
              </div>
            </aside>
          </div>
        ) : view === "knowledge" ? (
          <section className="content-page">
            <div className="content-toolbar">
              <span>
                <BookOpen size={19} />
                {policies.length} support articles{" "}
                <small>· Policies and account guides</small>
              </span>
              <div className="search-field">
                <Search size={16} />
                <input
                  aria-label="Search knowledge base"
                  placeholder="Search policies…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </div>
            <div className="knowledge-grid">
              {policies
                .filter((p) =>
                  `${p.title} ${p.content} ${p.tier}`
                    .toLowerCase()
                    .includes(query.toLowerCase()),
                )
                .map((p) => (
                  <button
                    className="knowledge-card"
                    key={p.id}
                    onClick={() => setPolicy({ ...p, score: 0 })}
                  >
                    <span className="knowledge-card-top">
                      <FileText size={22} />
                      <span className="plan-badge">
                        {p.tier === "all" ? "All plans" : p.tier}
                      </span>
                    </span>
                    <h3>{p.title}</h3>
                    <small>{p.section}</small>
                    <p>{p.content}</p>
                    <span className="card-link">
                      Read policy <ExternalLink size={13} />
                    </span>
                  </button>
                ))}
            </div>
            {!policies.filter((p) =>
              `${p.title} ${p.content} ${p.tier}`
                .toLowerCase()
                .includes(query.toLowerCase()),
            ).length && (
              <p className="empty-note">
                No matching policies. Try a different search.
              </p>
            )}
          </section>
        ) : view === "history" ? (
          <section className="content-page">
            <div className="content-toolbar">
              <span>
                <History size={19} />
                Current session <small>· {session?.id.slice(0, 8)}</small>
              </span>
              <button className="outline-button" onClick={exportSession}>
                <Download size={15} />
                Export JSON
              </button>
            </div>
            {messages.length ? (
              <div className="history-list">
                {messages.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => {
                      setView("playground");
                      setSelectedId(m.id);
                      if (m.role === "assistant") setDrawer(true);
                    }}
                  >
                    <span className={`history-icon ${m.role}`}>
                      {m.role === "assistant" ? (
                        <Activity size={19} />
                      ) : (
                        <UserRound size={19} />
                      )}
                    </span>
                    <div>
                      <strong>
                        {m.role === "assistant" ? "Relay assistant" : "You"}{" "}
                        {m.mode === "voice" && "· Voice"}
                      </strong>
                      <p>{m.content.slice(0, 180) || "Response in progress"}</p>
                    </div>
                    <time>
                      {new Date(m.createdAt).toLocaleTimeString("en-US", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </time>
                    <ChevronRight size={16} />
                  </button>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <History size={36} />
                <h2>Your next conversation starts here.</h2>
                <p>
                  Chat or talk to Relay. Every turn will appear in this session.
                </p>
                <button
                  className="primary-button"
                  onClick={() => setView("playground")}
                >
                  Open support desk
                </button>
              </div>
            )}
          </section>
        ) : (
          <section className="content-page settings-page">
            <div className="settings-card">
              <FlaskConical size={23} />
              <h2>Customer context</h2>
              <p>
                Explore support for different sample accounts. Changing the
                customer starts a new conversation and turns off service tests.
              </p>
              <label>
                Sample customer
                <select
                  value={profile}
                  disabled={resetting || !session}
                  onChange={(e) => {
                    void reset(e.target.value);
                  }}
                >
                  <option value="pro">Alex Morgan · Pro · Active</option>
                  <option value="starter">Jamie Chen · Starter · Active</option>
                  <option value="enterprise">
                    Taylor Reed · Enterprise · Active
                  </option>
                  <option value="expired">
                    Sam Rivera · Pro · Expired contract
                  </option>
                  <option value="unverified">
                    Unverified visitor · Verification required
                  </option>
                </select>
              </label>
              <label>
                Service resilience test
                <select
                  value={scenario}
                  onChange={(e) => setScenario(e.target.value as Scenario)}
                >
                  <option value="none">Normal operation</option>
                  <option value="timeout">Simulate model timeout</option>
                  <option value="rate_limit">Simulate rate limit (429)</option>
                  <option value="tool_failure">
                    Simulate tool service failure
                  </option>
                </select>
              </label>
              <p className="settings-hint">
                Optional review tool. A test banner stays visible until you
                return to normal operation.
              </p>
            </div>
            <div className="settings-card">
              <Settings2 size={23} />
              <h2>Runtime configuration</h2>
              <dl className="runtime-data">
                <div>
                  <dt>Answer engine</dt>
                  <dd>{health?.model || "Loading…"}</dd>
                </div>
                <div>
                  <dt>Backup provider</dt>
                  <dd>
                    {health
                      ? health.fallback === "openai"
                        ? "OpenAI · automatic failover"
                        : "None configured"
                      : "Loading…"}
                  </dd>
                </div>
                <div>
                  <dt>Vector search</dt>
                  <dd>{health?.retrieval || "Loading…"}</dd>
                </div>
                <div>
                  <dt>Session persistence</dt>
                  <dd>{health?.storage || "Loading…"}</dd>
                </div>
                <div>
                  <dt>Transport</dt>
                  <dd>Server-Sent Events</dd>
                </div>
                <div>
                  <dt>Voice</dt>
                  <dd>Browser speech + microphone analyser</dd>
                </div>
              </dl>
              <div className="config-note">
                <ShieldCheck size={17} />
                <p>
                  Model credentials are configured on the server. Demo mode
                  makes no LLM calls and incurs no model cost.
                </p>
              </div>
              <button className="outline-button" onClick={exportSession}>
                <Download size={15} />
                Export session
              </button>
              <button className="danger-button" onClick={() => void reset()}>
                <Trash2 size={15} />
                Reset conversation
              </button>
            </div>
          </section>
        )}
        <button
          className={`observability-bar ${drawer ? "opened" : ""}`}
          onClick={() => setDrawer(!drawer)}
        >
          <span>
            <PanelBottom size={16} />
            <strong>Under the hood</strong>
            <span className="observability-subtitle">
              Every step, out in the open.
            </span>
          </span>
          <span>
            {busy ? (
              <>
                <LoaderCircle size={13} className="spin" />
                {running?.name || "Processing"}
              </>
            ) : (
              <>
                <span className="status-dot" />
                {connection === "ready"
                  ? "Workspace ready"
                  : connection === "failed"
                    ? "Connection unavailable"
                    : "Connecting"}
              </>
            )}
            {metric && (
              <span className="bar-latency">
                {(metric.latencyMs / 1000).toFixed(1)}s
              </span>
            )}
            <ChevronDown size={15} className={drawer ? "rotate" : ""} />
          </span>
        </button>
        {drawer && (
          <section
            className="observability-drawer"
            aria-label="Observability drawer"
          >
            <div className="drawer-header">
              <div>
                <Activity size={18} />
                <strong>Under the hood</strong>
                <span>
                  {selected?.metrics?.traceId.slice(0, 8) ||
                    "Awaiting a conversation"}
                </span>
              </div>
              <button
                className="icon-button"
                aria-label="Close observability"
                onClick={() => setDrawer(false)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="drawer-tabs">
              {(["trace", "metrics", "events"] as const).map((t) => (
                <button
                  key={t}
                  className={tab === t ? "active" : ""}
                  onClick={() => setTab(t)}
                >
                  {t === "trace" ? (
                    <Terminal size={14} />
                  ) : t === "metrics" ? (
                    <Activity size={14} />
                  ) : (
                    <Zap size={14} />
                  )}
                  {t === "trace"
                    ? "Prompt trace"
                    : t === "metrics"
                      ? "Performance"
                      : "Tool events"}
                </button>
              ))}
              <select
                aria-label="Select response trace"
                value={selected?.id || ""}
                onChange={(e) => setSelectedId(e.target.value)}
              >
                <option value="" disabled>
                  Select response
                </option>
                {messages
                  .filter((m) => m.role === "assistant")
                  .map((m, i) => (
                    <option key={m.id} value={m.id}>
                      Response {i + 1}
                    </option>
                  ))}
              </select>
            </div>
            <div className="drawer-content">
              {tab === "trace" ? (
                selected?.trace ? (
                  <TraceView trace={selected.trace} />
                ) : (
                  <div className="drawer-empty">
                    <Terminal size={24} />
                    <p>
                      Send a message to inspect the exact system prompt,
                      retrieved context, and guardrail outcome.
                    </p>
                  </div>
                )
              ) : tab === "metrics" ? (
                metric ? (
                  <MetricView metric={metric} />
                ) : (
                  <div className="drawer-empty">
                    <Activity size={24} />
                    <p>
                      Latency, provider tokens, confidence, and estimated cost
                      appear after each response.
                    </p>
                  </div>
                )
              ) : selected?.steps?.length ? (
                <div className="event-list">
                  {selected.steps.map((s) => (
                    <div key={s.id}>
                      <span className={`event-status ${s.status}`}>
                        {s.status === "running" ? (
                          <LoaderCircle className="spin" size={14} />
                        ) : s.status === "error" ? (
                          <TriangleAlert size={14} />
                        ) : (
                          <Check size={14} />
                        )}
                      </span>
                      <div>
                        <strong>{s.name}</strong>
                        <p>{s.detail}</p>
                        {s.output !== undefined && (
                          <pre>{JSON.stringify(s.output, null, 2)}</pre>
                        )}
                      </div>
                      <span>
                        {s.duration !== undefined
                          ? `${s.duration} ms`
                          : "Running"}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="drawer-empty">
                  <Zap size={24} />
                  <p>The orchestration timeline will appear as tools run.</p>
                </div>
              )}
            </div>
          </section>
        )}
        <footer className="page-footer">
          <span>
            <Logo small />
            SUPPORT, IN SYNC.
          </span>
          <span>Built with care. Grounded in context.</span>
          <button onClick={() => setGuide(true)}>
            About Relay <ExternalLink size={12} />
          </button>
        </footer>
      </main>
      {(guide || policy) && (
        <div
          className="modal-backdrop"
          onClick={() => {
            setGuide(false);
            setPolicy(null);
          }}
        >
          <section
            ref={modal}
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label={policy?.title || "Demo quick guide"}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close icon-button"
              aria-label="Close dialog"
              onClick={() => {
                setGuide(false);
                setPolicy(null);
              }}
            >
              <X size={20} />
            </button>
            {policy ? (
              <>
                <span className="modal-kicker">
                  <FileText size={17} />
                  POLICY SOURCE
                </span>
                <h2>{policy.title}</h2>
                <p className="policy-section">
                  {policy.section} ·{" "}
                  {policy.tier === "all" ? "All plans" : `${policy.tier} plan`}
                </p>
                <div className="policy-content">{policy.content}</div>
                <dl className="runtime-data">
                  <div>
                    <dt>Chunk ID</dt>
                    <dd>
                      <code>{policy.id}</code>
                    </dd>
                  </div>
                  <div>
                    <dt>Retrieval score</dt>
                    <dd>
                      {policy.score
                        ? policy.score.toFixed(3)
                        : "Not retrieved in this turn"}
                    </dd>
                  </div>
                </dl>
                <div className="config-note">
                  <ShieldCheck size={17} />
                  <p>
                    This is a fictional demo policy. Source chunks are filtered
                    by the verified subscription tier before answering.
                  </p>
                </div>
              </>
            ) : (
              <>
                <span className="modal-kicker">
                  <Logo small />
                  WELCOME TO RELAY
                </span>
                <h2>Real support starts with context.</h2>
                <p>
                  Explore a complete support flow, with every decision visible.
                </p>
                <ol className="guide-list">
                  <li>
                    <strong>Start with a question.</strong>
                    <p>
                      Ask “Am I eligible for a refund?” Follow up with “Please
                      issue my refund” to run a simulated action.
                    </p>
                  </li>
                  <li>
                    <strong>Switch to voice.</strong>
                    <p>
                      Use Chrome or Edge, allow the microphone, and speak
                      naturally. Say something new or press Stop to interrupt.
                      Headphones help prevent speaker echo. Browser speech
                      recognition may use your browser vendor’s speech service.
                    </p>
                  </li>
                  <li>
                    <strong>Follow the evidence.</strong>
                    <p>
                      Open “Under the hood” to inspect tool results, prompts,
                      retrieval scores, latency, tokens, and estimated cost.
                    </p>
                  </li>
                  <li>
                    <strong>Test the edge cases.</strong>
                    <p>
                      Open Settings to try an expired contract, an unverified
                      identity, or an upstream timeout. Ask an unrelated
                      question to see a human handoff.
                    </p>
                  </li>
                </ol>
                <div className="config-note">
                  <FlaskConical size={18} />
                  <p>
                    Without an API key, answers use a deterministic policy
                    renderer. All customer identities, refunds, cancellations,
                    and handoffs are simulated. No real account is modified.
                  </p>
                </div>
                <button
                  className="primary-button"
                  onClick={() => setGuide(false)}
                >
                  Let’s try it
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
function TraceView({ trace }: { trace: Trace }) {
  return (
    <div className="trace-grid">
      <div>
        <span className="trace-label">SYSTEM PROMPT</span>
        <pre>{trace.system}</pre>
      </div>
      <div>
        <span className="trace-label">GROUNDING & TOOL CONTEXT</span>
        <pre>{tryPretty(trace.context)}</pre>
      </div>
      <div className="trace-verdict">
        <ShieldCheck size={17} />
        <span>{trace.verification}</span>
        <small>{trace.historyTurns} previous messages</small>
      </div>
      {!!trace.providerAttempts?.length && (
        <div>
          <span className="trace-label">PROVIDER ATTEMPTS</span>
          <pre>{JSON.stringify(trace.providerAttempts, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}
function MetricView({ metric: m }: { metric: Metrics }) {
  return (
    <>
      <div className="metric-grid">
        {[
          {
            label: "End-to-end latency",
            value: `${(m.latencyMs / 1000).toFixed(2)}s`,
            sub: "Request to final answer",
          },
          {
            label: "First answer token",
            value: `${(m.firstTokenMs / 1000).toFixed(2)}s`,
            sub: "Includes policy verification",
          },
          {
            label: "Model tokens",
            value: `${m.inputTokens + m.outputTokens}`,
            sub: `${m.inputTokens} input / ${m.outputTokens} output${m.tokensEstimated ? " · estimated" : ""}`,
          },
          {
            label: "Estimated model cost",
            value: `$${m.cost.toFixed(5)}`,
            sub: m.usageIncomplete
              ? "Completed provider only · failed usage unknown"
              : "Configured per-token pricing",
          },
          {
            label: "Retrieval score",
            value: m.confidence.toFixed(3),
            sub: "Threshold: 0.390 · not a probability",
          },
          { label: "Answer engine", value: m.model, sub: m.retrieval },
        ].map((x) => (
          <div className="metric-card" key={x.label}>
            <span>{x.label}</span>
            <strong>{x.value}</strong>
            <small>{x.sub}</small>
          </div>
        ))}
      </div>
      <p className="metric-note">
        {m.usageIncomplete &&
          "Failed provider attempts did not report complete usage. Displayed tokens and cost cover only the completed response and may understate total provider charges. "}
        Demo answers use zero model tokens. Metrics measure this request; they
        are not aggregate production statistics.
      </p>
    </>
  );
}
function tryPretty(s: string) {
  try {
    return JSON.stringify(JSON.parse(s), null, 2);
  } catch {
    return s;
  }
}
async function checkJSON(r: Response) {
  if (!r.ok) {
    const data = await r.json().catch(() => ({}));
    throw new Error(data.error || `Request failed (${r.status})`);
  }
  return r.json();
}
createRoot(document.getElementById("root")!).render(<App />);
