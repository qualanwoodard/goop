import Wings from "../components/Wings/Wings";
import ChatComposer from "../features/chat/ChatComposer/ChatComposer";
import type { SubmittedMessage } from "../features/chat/types";
import ExperienceHost from "../features/experiences/ExperienceHost";
import useExperience from "../features/experiences/useExperience";
import { motionStyles } from "../styles/motion";
import ThemeToggle from "./theme/ThemeToggle";
import useTheme from "./theme/useTheme";
import useIntroSequence from "./useIntroSequence";
import useLayoutTransition from "./useLayoutTransition";
import "./App.css";

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const experience = useExperience();
  const intro = useIntroSequence();
  const inExperience = experience.selectedId !== null;
  const { composerRef, presenceRef, captureLayout } =
    useLayoutTransition(inExperience);

  async function submitMessage(message: SubmittedMessage) {
    if (!inExperience) captureLayout();
    intro.complete();
    return experience.submit(message);
  }

  function returnHome() {
    captureLayout();
    experience.leave();
    composerRef.current
      ?.querySelector("textarea")
      ?.focus({ preventScroll: true });
  }

  return (
    <main
      className="app-shell"
      style={motionStyles}
      data-intro-stage={intro.stage}
      data-view={inExperience ? "experience" : "home"}
    >
      {inExperience && (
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
      {experience.error && (
        <div className="experience-error" role="alert">
          <span>{experience.error}</span>
          <button
            type="button"
            onClick={() => {
              void experience.reload();
            }}
          >
            {inExperience ? "Try again" : "Dismiss"}
          </button>
        </div>
      )}
      {experience.snapshot ? (
        <ExperienceHost
          snapshot={experience.snapshot}
          connection={experience.connection}
          readingStates={experience.readingStates}
          onRetry={() => {
            void experience.retry();
          }}
          onSelectTopic={(id, index) => {
            void experience.selectTopic(id, index);
          }}
        />
      ) : null}
      <div
        ref={composerRef}
        className="chat-composer-container"
        onAnimationEnd={intro.onComposerEntered}
      >
        <ChatComposer
          animatePlaceholder={intro.stage === "ready" && !inExperience}
          placeholder={inExperience ? "Ask something…" : undefined}
          busy={experience.snapshot?.request.status === "preparing"}
          disabled={
            experience.submitting ||
            (inExperience &&
              (!experience.snapshot || experience.connection !== "connected"))
          }
          onStop={() => {
            void experience.stop();
          }}
          onSubmit={submitMessage}
        />
      </div>
      {!inExperience && (
        <p className="home-demo-note">
          Local demo · Experiences stay available while the demo service runs.
        </p>
      )}
    </main>
  );
}
