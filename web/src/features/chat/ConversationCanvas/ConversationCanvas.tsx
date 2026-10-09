import type { ResponseState, SubmittedMessage } from "../types";
import type { DemoResponseKind } from "../demo/demoResponse";
import OrangutanPreview from "../demo/OrangutanPreview";
import "./ConversationCanvas.css";

type ConversationCanvasProps = {
  message: SubmittedMessage;
  state: ResponseState;
  responseKind: DemoResponseKind;
  onRetry: () => void;
  onExample: () => void;
};

function getStatusText(state: ResponseState, isExample: boolean) {
  if (state === "preparing")
    return isExample ? "Preparing the example…" : "Preparing your canvas…";
  if (state === "stopped") return "Preview paused";
  return isExample
    ? "Example answer · Design preview"
    : "Design preview · Agent responses aren’t connected yet";
}

function AnswerSkeleton() {
  return (
    <div className="answer-layout answer-skeleton" aria-hidden="true">
      <div className="skeleton-visual">
        <svg viewBox="0 0 48 48">
          <rect x="8" y="10" width="32" height="28" rx="5" />
          <circle cx="18" cy="20" r="3" />
          <path d="m11 34 10-10 7 7 5-5 6 8" />
        </svg>
      </div>
      <div className="skeleton-details">
        <div className="skeleton-introduction">
          <span />
          <span />
          <span />
        </div>
        <div className="skeleton-card" />
      </div>
    </div>
  );
}

function AnswerContent({
  state,
  responseKind,
  onRetry,
  onExample,
}: Omit<ConversationCanvasProps, "message">) {
  if (state === "stopped") {
    return (
      <div className="canvas-empty">
        <span className="canvas-empty-symbol" aria-hidden="true">
          Ⅱ
        </span>
        <h2>Take your time.</h2>
        <p>Your question is still here. Continue whenever you’re ready.</p>
        <button type="button" className="canvas-button" onClick={onRetry}>
          Continue preview <span aria-hidden="true">→</span>
        </button>
      </div>
    );
  }
  if (responseKind === "orangutan") {
    return state === "preparing" ? <AnswerSkeleton /> : <OrangutanPreview />;
  }
  // Ordinary prompts show the empty canvas even while the demo timer is pending.
  return (
    <div className="canvas-empty">
      <span className="canvas-empty-symbol" aria-hidden="true">
        ✳
      </span>
      <h2>A space for your answer.</h2>
      <p>
        The send transition is ready to try. Explore the orangutan example to
        see how an answer could take shape.
      </p>
      <button type="button" className="canvas-button" onClick={onExample}>
        Explore orangutans <span aria-hidden="true">→</span>
      </button>
    </div>
  );
}

export default function ConversationCanvas({
  message,
  state,
  responseKind,
  onRetry,
  onExample,
}: ConversationCanvasProps) {
  return (
    <section className="conversation-canvas" aria-label="Conversation canvas">
      <header className="question-context">
        <span className="canvas-eyebrow">Your question</span>
        <h1>{message.text || "Take a look at these files"}</h1>
        {message.files.length > 0 && (
          <ul className="submitted-files" aria-label="Submitted attachments">
            {message.files.map((file, index) => (
              <li key={`${file.name}-${index}`}>{file.name}</li>
            ))}
          </ul>
        )}
      </header>
      <div className="canvas-content" aria-busy={state === "preparing"}>
        <AnswerContent
          state={state}
          responseKind={responseKind}
          onRetry={onRetry}
          onExample={onExample}
        />
      </div>
      <p className="canvas-status" role="status">
        {state === "preparing" && (
          <span className="status-dot" aria-hidden="true" />
        )}
        {getStatusText(state, responseKind === "orangutan")}
      </p>
    </section>
  );
}
