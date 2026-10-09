import Wings from "../components/Wings/Wings";
import ChatComposer from "../features/chat/ChatComposer/ChatComposer";
import ConversationCanvas from "../features/chat/ConversationCanvas/ConversationCanvas";
import { examplePrompt } from "../features/chat/demo/demoResponse";
import type { SubmittedMessage } from "../features/chat/types";
import useConversation from "../features/chat/useConversation";
import { motionStyles } from "../styles/motion";
import ThemeToggle from "./theme/ThemeToggle";
import useTheme from "./theme/useTheme";
import useIntroSequence from "./useIntroSequence";
import useLayoutTransition from "./useLayoutTransition";
import "./App.css";

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const conversation = useConversation();
  const intro = useIntroSequence();
  const inConversation = conversation.message !== null;
  const { composerRef, presenceRef, captureLayout } =
    useLayoutTransition(inConversation);

  function submitMessage(message: SubmittedMessage) {
    if (!inConversation) captureLayout();
    intro.complete();
    conversation.submit(message);
  }

  function returnHome() {
    captureLayout();
    conversation.reset();
    // The same composer stays mounted, retaining its unsent draft and attachments.
    composerRef.current
      ?.querySelector("textarea")
      ?.focus({ preventScroll: true });
  }

  return (
    <main
      className="app-shell"
      style={motionStyles}
      data-intro-stage={intro.stage}
      data-view={inConversation ? "conversation" : "home"}
    >
      {inConversation && (
        <button type="button" className="back-to-start" onClick={returnHome}>
          <span aria-hidden="true">←</span> Back to start
        </button>
      )}
      <ThemeToggle theme={theme} onToggle={toggleTheme} />
      <div className="agent-presence" ref={presenceRef}>
        <Wings
          state={
            intro.stage === "composer"
              ? "hidden"
              : intro.stage === "wings"
                ? "entering"
                : "idle"
          }
          onSettled={intro.onWingsEntered}
        />
      </div>
      {conversation.message && (
        <ConversationCanvas
          key={conversation.requestVersion}
          message={conversation.message}
          state={conversation.responseState}
          responseKind={conversation.responseKind}
          onRetry={conversation.retry}
          onExample={() => submitMessage({ text: examplePrompt, files: [] })}
        />
      )}
      <div
        ref={composerRef}
        className="chat-composer-container"
        onAnimationEnd={intro.onComposerEntered}
      >
        <ChatComposer
          animatePlaceholder={intro.stage === "ready" && !inConversation}
          placeholder={inConversation ? "Ask something…" : undefined}
          busy={conversation.responseState === "preparing"}
          onStop={conversation.stop}
          onSubmit={submitMessage}
        />
      </div>
    </main>
  );
}
