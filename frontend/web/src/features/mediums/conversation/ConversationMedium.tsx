import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import type { ExperienceMessage } from "../../experiences/types";
import { conversationExchanges, exchangeLabel } from "./exchanges";
import usePromptHandoff from "./usePromptHandoff";
import MarkdownResponse from "./MarkdownResponse";
import "./ConversationMedium.css";

export type ConversationReadingState = {
  messageId: string | null;
  scrollTop: number;
};
type ConversationMediumProps = {
  messages: ExperienceMessage[];
  readingState: ConversationReadingState;
  responseId: string;
};

// A visual reveal for the complete demo replies. The service transcript remains
// presentation state; placeholder text is provided locally.
function useResponseReveal(
  message: ExperienceMessage | undefined,
  responseId: string,
  paused: boolean,
) {
  const initial = { id: message?.id, responseId, count: 0 };
  const progress = useRef(initial);
  const [reveal, setReveal] = useState(initial);
  useEffect(() => {
    if (!message || paused) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let count =
      progress.current.id === message.id &&
      progress.current.responseId === responseId
        ? progress.current.count
        : 0;
    let timer: number | undefined;
    const advance = () => {
      count =
        reducedMotion.matches || message.status === "stopped"
          ? message.text.length
          : Math.min(message.text.length, count + 4);
      const next = { id: message.id, responseId, count };
      progress.current = next;
      setReveal(next);
      if (count >= message.text.length) window.clearInterval(timer);
    };
    advance();
    if (count < message.text.length) timer = window.setInterval(advance, 24);
    reducedMotion.addEventListener("change", advance);
    return () => {
      window.clearInterval(timer);
      reducedMotion.removeEventListener("change", advance);
    };
  }, [message?.id, message?.text, message?.status, responseId, paused]);
  return reveal.id === message?.id && reveal.responseId === responseId
    ? reveal.count
    : 0;
}

export default function ConversationMedium({
  messages,
  readingState,
  responseId,
}: ConversationMediumProps) {
  const exchanges = conversationExchanges(messages);
  const latestExchange = exchanges.at(-1);
  const latest = latestExchange?.responses.at(-1);
  const [navigation, setNavigation] = useState({
    latestId: latestExchange?.id,
    selectedId: readingState.messageId,
  });
  const selectedId =
    navigation.latestId === latestExchange?.id ? navigation.selectedId : null;
  const exchange =
    exchanges.find(
      (item) =>
        item.id === selectedId ||
        item.responses.some((response) => response.id === selectedId),
    ) ?? latestExchange;
  const isLatest = exchange?.id === latestExchange?.id;
  const [handoffBusy, setHandoffBusy] = useState(false);
  const revealed = useResponseReveal(latest, responseId, handoffBusy);
  const typing =
    !!latest && (latest.status === "pending" || revealed < latest.text.length);
  const sheetRef = useRef<HTMLElement>(null);
  const firstLayout = useRef(true);
  const following = useRef(false);
  const historyRef = useRef<HTMLDivElement>(null);
  const historyButtonRef = useRef<HTMLButtonElement>(null);
  const historyId = useId();
  const [historyOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    if (navigation.latestId !== latestExchange?.id) {
      setNavigation({ latestId: latestExchange?.id, selectedId: null });
      readingState.messageId = null;
      readingState.scrollTop = 0;
      setHistoryOpen(false);
    }
  }, [latestExchange?.id, navigation.latestId, readingState]);

  useLayoutEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    sheet.scrollTop = firstLayout.current ? readingState.scrollTop : 0;
    following.current =
      sheet.scrollHeight - sheet.scrollTop - sheet.clientHeight < 40;
    firstLayout.current = false;
  }, [exchange?.id, readingState]);

  useLayoutEffect(() => {
    if (
      sheetRef.current &&
      following.current &&
      !handoffBusy &&
      isLatest &&
      latest?.status !== "stopped" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      sheetRef.current.scrollTop = sheetRef.current.scrollHeight;
    }
  }, [revealed, typing, isLatest, latest?.status, handoffBusy]);

  useEffect(() => {
    if (!historyOpen) return;
    const dismiss = (event: PointerEvent) => {
      if (!historyRef.current?.contains(event.target as Node))
        setHistoryOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setHistoryOpen(false);
        historyButtonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [historyOpen]);

  function navigate(id: string) {
    const selectedId = id === latestExchange?.id ? null : id;
    readingState.messageId = selectedId;
    readingState.scrollTop = 0;
    setNavigation({ latestId: latestExchange?.id, selectedId });
    setHistoryOpen(false);
    sheetRef.current?.focus({ preventScroll: true });
  }

  const content = (
    <div className="conversation-sheet-content">
      {exchange?.prompt && (
        <div className="conversation-prompt">
          <span className="conversation-label">You</span>
          {exchange.prompt.text && <p>{exchange.prompt.text}</p>}
          <Attachments message={exchange.prompt} />
        </div>
      )}
      {exchange?.responses.map((message) => {
        const revealing = message.id === latest?.id && typing;
        const text =
          message.id === latest?.id
            ? message.text.slice(0, revealed)
            : message.text;
        return (
          <section
            className="conversation-response"
            key={message.id}
            aria-label="Goop response"
          >
            <span className="conversation-label">Goop</span>
            <div aria-hidden={revealing || undefined}>
              {text && (
                <div
                  className={
                    message.id === latest?.id ? "response-arrival" : undefined
                  }
                  key={
                    message.id + (message.id === latest?.id ? responseId : "")
                  }
                >
                  <MarkdownResponse text={text} />
                </div>
              )}
              {revealing && !text && (
                <p className="response-waiting">
                  Thinking through your question…
                </p>
              )}
              {revealing && text && (
                <span className="typing-caret" aria-hidden="true" />
              )}
            </div>
            <Attachments message={message} />
            {message.status === "stopped" && (
              <p className="message-progress">Response stopped</p>
            )}
          </section>
        );
      })}
      {exchange?.responses.length === 0 && (
        <p className="message-progress">Waiting for a response…</p>
      )}
    </div>
  );
  const handoff = usePromptHandoff(
    {
      id: exchange?.id,
      latestId: latestExchange?.id,
      content,
      scrollTop: readingState.scrollTop,
    },
    sheetRef,
  );
  useLayoutEffect(() => {
    setHandoffBusy(handoff.phase !== "idle");
  }, [handoff.phase]);

  if (!exchange) return null;
  return (
    <div className="conversation-medium" data-viewing-latest={isLatest}>
      <div className="conversation-toolbar">
        <div
          className="conversation-history-control"
          ref={historyRef}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node))
              setHistoryOpen(false);
          }}
        >
          <button
            type="button"
            className="conversation-history-toggle"
            ref={historyButtonRef}
            aria-expanded={historyOpen}
            aria-controls={historyId}
            onClick={() => setHistoryOpen(!historyOpen)}
          >
            History <span aria-hidden="true">·</span> {exchanges.length}
          </button>
          {historyOpen && (
            <nav
              id={historyId}
              className="conversation-history"
              aria-label="Conversation history"
            >
              <span className="conversation-label">In this conversation</span>
              <ol>
                {exchanges.map((item, index) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-current={
                        exchange.id === item.id ? "true" : undefined
                      }
                      onClick={() => navigate(item.id)}
                    >
                      <span className="history-number" aria-hidden="true">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="history-question">
                        {exchangeLabel(item)}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          )}
        </div>
      </div>
      <div
        className="conversation-surface"
        data-handoff={handoff.phase}
        style={{ "--prompt-travel": `${handoff.travel}px` } as CSSProperties}
      >
        {handoff.phase === "leaving" && handoff.outgoing && (
          <div className="conversation-outgoing" aria-hidden="true" inert>
            <div
              style={{
                transform: `translateY(-${handoff.outgoing.scrollTop}px)`,
              }}
            >
              {handoff.outgoing.content}
            </div>
          </div>
        )}
        <article
          className="conversation-sheet"
          ref={sheetRef}
          data-message-id={exchange.responses.at(-1)?.id ?? exchange.id}
          aria-label="Conversation exchange"
          tabIndex={0}
          onScroll={() => {
            const sheet = sheetRef.current;
            if (!sheet) return;
            readingState.scrollTop = sheet.scrollTop;
            following.current =
              sheet.scrollHeight - sheet.scrollTop - sheet.clientHeight < 40;
          }}
        >
          {content}
        </article>
      </div>
      <span className="conversation-announcement" role="status">
        {isLatest &&
          (typing
            ? "Goop is replying…"
            : latest?.status === "stopped"
              ? "Response stopped"
              : latest
                ? "Goop’s response is ready."
                : "Waiting for a response…")}
      </span>
    </div>
  );
}

function Attachments({ message }: { message: ExperienceMessage }) {
  if (!message.attachments.length) return null;
  return (
    <ul className="message-attachments" aria-label="Submitted attachments">
      {message.attachments.map((file) => (
        <li key={file.id}>
          {file.name} <span>· Preview attachment</span>
        </li>
      ))}
    </ul>
  );
}
