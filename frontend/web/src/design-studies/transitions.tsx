import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { createRoot } from "react-dom/client";
import Wings from "../components/Wings/Wings";
import ChatComposer from "../features/chat/ChatComposer/ChatComposer";
import ThemeToggle from "../app/theme/ThemeToggle";
import useTheme from "../app/theme/useTheme";
import MarkdownResponse from "../features/mediums/conversation/MarkdownResponse";
import { motionStyles } from "../styles/motion";
import "../styles/theme.css";
import "../styles/global.css";
import "../features/mediums/conversation/ConversationMedium.css";
import "./transitions.css";

const directions = [
  {
    name: "01 · Soft dissolve",
    description:
      "The answer settles away. Your next question and its reply arrive in the same place.",
    key: "dissolve",
  },
  {
    name: "02 · Prompt handoff",
    description:
      "Your question rises from the composer. The reply enters gently from the other side.",
    key: "handoff",
  },
  {
    name: "03 · Carry forward",
    description:
      "A short excerpt stays in view, connecting the previous answer to your next question.",
    key: "carry",
  },
];
const samples = [
  {
    prompt: "How should we approach the launch?",
    excerpt: "Start with a small audience and a clear first outcome.",
    answer:
      "# Start small. Learn deliberately.\n\nIntroduce the product to a focused group before widening access. A clear first use case will teach us more than a broad launch.\n\n## Three things to get right\n\n1. **Define the audience.** Choose people with a recurring need.\n2. **Make the first outcome clear.** Show what success looks like.\n3. **Close the feedback loop.** Talk to people after their first session.\n\n> Start with a small audience and a clear first outcome.",
  },
  {
    prompt: "What should we measure?",
    excerpt:
      "Measure completed tasks, return usage, and the moments people get stuck.",
    answer:
      "# Measure useful outcomes.\n\nFor that initial group, pair a few behavioral signals with direct feedback. **Returning to finish real work** matters more than counting visits alone.\n\n| Signal | What it tells us |\n| --- | --- |\n| Completed tasks | The core workflow is useful |\n| Return usage | The need is recurring |\n| Points of friction | Where to improve next |\n\n## Look at the whole picture\n\nReview these signals together each week. If people return but struggle to finish, improve the workflow before expanding access.",
  },
  {
    prompt: "Turn that into a rollout plan.",
    excerpt: "Expand in stages, with a clear decision point at each step.",
    answer:
      "# A measured path to launch\n\nUse those signals as decision points. Keep the scope narrow until the experience is consistently useful.\n\n## 1. Private preview\n\nInvite a small group and watch them complete a real task. Capture where they succeed and where they hesitate.\n\n## 2. Limited release\n\n- Review the top sources of friction each week.\n- Assign an owner to each recurring issue.\n- Expand when people return naturally.\n\n## 3. Keep the release reversible\n\n```yaml\nrelease:\n  audience: preview\n  rollout_percent: 10\n  feedback: enabled\n```\n\n> Expand because the experience is ready, not because the calendar says so.",
  },
  {
    prompt: "What should we do first?",
    excerpt:
      "Choose one audience, one task, and one person to own the preview.",
    answer:
      "# Make the first week concrete.\n\nBegin with **one audience and one useful task**. That gives the team a clear place to focus.\n\n1. Write a one-sentence definition of a successful session.\n2. Invite five people who have that need today.\n3. Observe their first attempt, without coaching.\n4. Review what happened before inviting more people.\n\nThe goal is a reliable first experience. The rest of the rollout can follow.",
  },
];
type Turn = (typeof samples)[number] & { id: number };
type Phase = "idle" | "leaving" | "prompt" | "waiting" | "answer";
const initialTurn = { ...samples[0], id: 0 };

function Transitions() {
  const { theme, toggleTheme } = useTheme();
  const [direction, setDirection] = useState(1);
  const [slow, setSlow] = useState(false);
  const [delay, setDelay] = useState(700);
  const [reduced, setReduced] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [turns, setTurns] = useState<Turn[]>([initialTurn]);
  const [selected, setSelected] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [outgoing, setOutgoing] = useState<Turn | null>(null);
  const [history, setHistory] = useState(false);
  const [notice, setNotice] = useState("");
  const sheetRef = useRef<HTMLElement>(null);
  const promptRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);
  const historyRef = useRef<HTMLDetailsElement>(null);
  const scroll = useRef(0);
  const [travel, setTravel] = useState(200);
  const current = turns[selected];
  const busy = phase !== "idle";
  const factor = slow ? 2 : 1;
  const duration = (ms: number) => (reduced ? 0 : ms * factor);
  const nextSample = samples[((turns.length - 1) % (samples.length - 1)) + 1];
  const previous = turns[selected - 1];

  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (phase === "idle") return;
    const next: Record<Exclude<Phase, "idle">, [Phase, number]> = {
      leaving: ["prompt", duration(240)],
      prompt: ["waiting", duration(520)],
      waiting: ["answer", delay],
      answer: ["idle", duration(560)],
    };
    const [nextPhase, wait] = next[phase];
    const timer = window.setTimeout(() => setPhase(nextPhase), wait);
    return () => window.clearTimeout(timer);
  }, [phase, slow, reduced, delay]);

  useLayoutEffect(() => {
    if (phase !== "leaving" || !sheetRef.current) return;
    sheetRef.current.scrollTop = 0;
    const source = composerRef.current?.getBoundingClientRect();
    const target = promptRef.current?.getBoundingClientRect();
    if (source && target) setTravel(Math.max(0, source.top - target.top));
  }, [phase]);

  useEffect(() => {
    if (!history) return;
    const close = (event: PointerEvent) => {
      if (!historyRef.current?.contains(event.target as Node))
        setHistory(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setHistory(false);
        historyRef.current?.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [history]);

  function send(prompt: string) {
    if (busy) return false;
    scroll.current = sheetRef.current?.scrollTop ?? 0;
    setOutgoing(current);
    const sample = samples.find((item) => item.prompt === prompt) ?? nextSample;
    setTurns((all) => [...all, { ...sample, prompt, id: all.length }]);
    setSelected(turns.length);
    setHistory(false);
    setNotice("");
    setPhase("leaving");
    return true;
  }

  function reset(nextDirection = direction) {
    setPhase("idle");
    setDirection(nextDirection);
    setTurns([initialTurn]);
    setSelected(0);
    setOutgoing(null);
    setHistory(false);
    setNotice("");
    if (sheetRef.current) sheetRef.current.scrollTop = 0;
  }

  function replay() {
    if (busy || !outgoing) return;
    scroll.current = 0;
    setPhase("leaving");
    setHistory(false);
  }

  const phaseText =
    phase === "leaving"
      ? "Previous answer settling"
      : phase === "prompt"
        ? "Your question arrives"
        : phase === "waiting"
          ? "Goop is thinking…"
          : phase === "answer"
            ? "Goop’s reply arrives"
            : "Ready for your next question";
  const styles = {
    ...motionStyles,
    "--leave-duration": `${duration(240)}ms`,
    "--prompt-duration": `${duration(520)}ms`,
    "--answer-duration": `${duration(560)}ms`,
    "--prompt-travel": `${travel}px`,
  } as CSSProperties;

  return (
    <main
      className="transition-study"
      style={styles}
      data-direction={directions[direction].key}
      data-phase={phase}
    >
      <div className="transition-controls">
        <span className="conversation-label">Transition studies</span>
        <div
          className="transition-directions"
          role="group"
          aria-label="Transition direction"
        >
          {directions.map((item, index) => (
            <button
              type="button"
              key={item.key}
              aria-pressed={direction === index}
              onClick={() => reset(index)}
            >
              {item.name}
            </button>
          ))}
        </div>
        <div className="transition-settings">
          <label>
            <input
              type="checkbox"
              checked={slow}
              disabled={busy}
              onChange={(event) => setSlow(event.target.checked)}
            />{" "}
            Slow motion
          </label>
          <label>
            <span className="sr-only">Response delay</span>
            <select
              value={delay}
              disabled={busy}
              onChange={(event) => setDelay(Number(event.target.value))}
            >
              <option value={700}>Quick reply</option>
              <option value={2400}>Thinking pause</option>
            </select>
          </label>
        </div>
      </div>
      <header className="transition-header">
        <div className="transition-breadcrumb">
          <a href="/" aria-label="Goop home">
            goop
          </a>
          <span aria-hidden="true">/</span>
          <span>Planning a thoughtful launch</span>
        </div>
        <div className="transition-wings">
          <Wings state="idle" onSettled={() => {}} />
        </div>
        <ThemeToggle theme={theme} onToggle={toggleTheme} />
      </header>
      <section
        className="transition-workspace"
        aria-label="Conversation transition preview"
      >
        <div className="transition-history-row">
          <details
            ref={historyRef}
            className="transition-history"
            open={history}
            onToggle={(event) => setHistory(event.currentTarget.open)}
          >
            <summary
              onClick={(event) => {
                event.preventDefault();
                if (!busy) setHistory(!history);
              }}
              aria-disabled={busy}
            >
              History · {turns.length}
            </summary>
            <nav aria-label="Conversation history">
              <span className="conversation-label">In this conversation</span>
              {turns.map((turn, index) => (
                <button
                  key={turn.id}
                  type="button"
                  aria-current={selected === index ? "true" : undefined}
                  onClick={() => {
                    setSelected(index);
                    setOutgoing(null);
                    setHistory(false);
                    sheetRef.current?.scrollTo({ top: 0 });
                    sheetRef.current?.focus();
                  }}
                >
                  {turn.prompt}
                </button>
              ))}
            </nav>
          </details>
        </div>
        <div className="transition-surface">
          {phase === "leaving" && outgoing && (
            <div className="transition-outgoing" aria-hidden="true">
              <div
                className="conversation-sheet-content"
                style={{ transform: `translateY(-${scroll.current}px)` }}
              >
                <div className="conversation-prompt">
                  <span className="conversation-label">You</span>
                  <p>{outgoing.prompt}</p>
                </div>
                <div className="conversation-response">
                  <span className="conversation-label">Goop</span>
                  <MarkdownResponse text={outgoing.answer} />
                </div>
              </div>
            </div>
          )}
          <article
            ref={sheetRef}
            className="transition-sheet"
            tabIndex={0}
            aria-label="Current exchange"
            aria-busy={busy}
          >
            <div
              className="conversation-sheet-content transition-incoming"
              key={`${current.id}-${phase === "leaving" ? "staging" : "visible"}`}
            >
              {direction === 2 && previous && (
                <div className="transition-context">
                  <span className="conversation-label">
                    From our last exchange
                  </span>
                  <p>{previous.excerpt}</p>
                </div>
              )}
              <div
                className="conversation-prompt transition-prompt"
                ref={promptRef}
              >
                <span className="conversation-label">You</span>
                <p>{current.prompt}</p>
              </div>
              <section
                className="conversation-response transition-response"
                aria-label="Goop response"
              >
                <span className="conversation-label">Goop</span>
                {phase === "answer" || phase === "idle" ? (
                  <div className="transition-answer">
                    <MarkdownResponse text={current.answer} />
                  </div>
                ) : (
                  <div className="transition-thinking">
                    <span className="transition-breath" /> Thinking through your
                    question…
                  </div>
                )}
              </section>
            </div>
          </article>
        </div>
      </section>
      <footer className="transition-footer">
        <div className="transition-suggestion">
          <span>{nextSample.prompt}</span>
          <button
            type="button"
            disabled={busy}
            onClick={() => send(nextSample.prompt)}
          >
            Play follow-up <span aria-hidden="true">↗</span>
          </button>
        </div>
        <div className="transition-composer" ref={composerRef}>
          <ChatComposer
            animatePlaceholder={false}
            placeholder="Try a follow-up…"
            disabled={busy}
            onSubmit={(message) => {
              if (message.files.length) {
                setNotice(
                  "This study previews text exchanges. Remove the attachment to try the transition.",
                );
                return false;
              }
              return send(message.text);
            }}
          />
        </div>
        <div className="transition-review">
          <div>
            <p>{directions[direction].description}</p>
            <span className="transition-status" role="status">
              {notice || (reduced ? "Reduced motion · " : "") + phaseText}
            </span>
          </div>
          <button type="button" disabled={busy || !outgoing} onClick={replay}>
            Replay
          </button>
          <button type="button" onClick={() => reset()}>
            Reset
          </button>
        </div>
        <p className="transition-demo-note">
          Motion study · Replies are scripted.{" "}
          <a href="/conversation-studies.html">Layout studies</a>
        </p>
      </footer>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<Transitions />);
