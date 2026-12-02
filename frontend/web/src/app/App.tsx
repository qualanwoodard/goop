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
  const inExperience = experience.preview !== null;
  const { composerRef, presenceRef, captureLayout } =
    useLayoutTransition(inExperience);

  async function submitMessage(message: SubmittedMessage) {
    if (!inExperience) captureLayout();
    intro.complete();
    return experience.submit(message);
  }

  function returnHome() {
    if (inExperience) {
      captureLayout();
      experience.leave();
    }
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
      <div className="experience-breadcrumb">
        <button
          type="button"
          className="experience-home"
          aria-label="Goop home"
          title="Goop home"
          onClick={returnHome}
        >
          goop
        </button>
        {inExperience && experience.preview?.title && (
          <span className="experience-extension">
            <span className="experience-divider" aria-hidden="true">
              /
            </span>
            <span className="experience-title" title={experience.preview.title}>
              {experience.preview.title}
            </span>
          </span>
        )}
      </div>
      <ThemeToggle theme={theme} onToggle={toggleTheme} />
      <div className="agent-presence" ref={presenceRef}>
        <Wings
          theme={theme}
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
      {!inExperience && (
        <div className="home-introduction">
          <h1>A little help with your everyday.</h1>
          <p>Make a plan, find an idea, or figure out what’s next.</p>
        </div>
      )}
      {experience.preview ? (
        <ExperienceHost
          preview={experience.preview}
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
          home={!inExperience}
          animatePlaceholder={intro.stage === "ready" && !inExperience}
          placeholder={inExperience ? "Continue the conversation…" : undefined}
          busy={experience.preview?.response.status === "preparing"}
          onStop={() => {
            void experience.stop();
          }}
          onSubmit={submitMessage}
        />
      </div>
    </main>
  );
}
